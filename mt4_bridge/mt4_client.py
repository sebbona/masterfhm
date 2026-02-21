"""
MT4 Bridge Client - Connexion Python vers MetaTrader 4
Pour utilisation avec Vantage Broker
"""

import os
import csv
import time
from pathlib import Path
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from dataclasses import dataclass
from enum import Enum

class TradeSide(Enum):
    BUY = "BUY"
    SELL = "SELL"

@dataclass
class MarketPrice:
    symbol: str
    bid: float
    ask: float
    spread: float
    time: str

@dataclass
class OpenTrade:
    ticket: int
    symbol: str
    side: str
    lots: float
    open_price: float
    sl: float
    tp: float
    profit: float
    open_time: str

@dataclass
class AccountInfo:
    balance: float
    equity: float
    last_heartbeat: datetime

class MT4Bridge:
    """
    Client Python pour communiquer avec MT4 via fichiers CSV.
    L'EA PythonBridge.mq4 doit être actif sur MT4.
    """
    
    def __init__(self, mt4_data_path: str = None):
        """
        Args:
            mt4_data_path: Chemin vers le dossier MQL4/Files de MT4
                          Par défaut: C:/Users/{USER}/AppData/Roaming/MetaQuotes/Terminal/Common/Files
        """
        if mt4_data_path:
            self.data_path = Path(mt4_data_path)
        else:
            # Chemin par défaut Windows pour les fichiers communs MT4
            appdata = os.environ.get('APPDATA', '')
            self.data_path = Path(appdata) / 'MetaQuotes' / 'Terminal' / 'Common' / 'Files'
        
        self.prices_file = self.data_path / 'market_prices.csv'
        self.trades_file = self.data_path / 'open_trades.csv'
        self.commands_file = self.data_path / 'python_commands.csv'
        self.heartbeat_file = self.data_path / 'heartbeat.txt'
        
        self._connected = False
    
    def is_connected(self) -> bool:
        """Vérifie si MT4 est connecté (heartbeat récent)"""
        try:
            if not self.heartbeat_file.exists():
                return False
            
            with open(self.heartbeat_file, 'r') as f:
                lines = f.readlines()
                if len(lines) >= 1:
                    last_time_str = lines[0].strip()
                    last_time = datetime.strptime(last_time_str, '%Y.%m.%d %H:%M:%S')
                    
                    # Connecté si heartbeat < 5 secondes
                    if datetime.now() - last_time < timedelta(seconds=5):
                        self._connected = True
                        return True
            
            self._connected = False
            return False
        except Exception as e:
            print(f"Heartbeat check error: {e}")
            return False
    
    def get_account_info(self) -> Optional[AccountInfo]:
        """Récupère les infos du compte depuis le heartbeat"""
        try:
            if not self.heartbeat_file.exists():
                return None
            
            with open(self.heartbeat_file, 'r') as f:
                lines = f.readlines()
                if len(lines) >= 3:
                    last_time_str = lines[0].strip()
                    balance = float(lines[1].strip())
                    equity = float(lines[2].strip())
                    
                    last_time = datetime.strptime(last_time_str, '%Y.%m.%d %H:%M:%S')
                    
                    return AccountInfo(
                        balance=balance,
                        equity=equity,
                        last_heartbeat=last_time
                    )
            return None
        except Exception as e:
            print(f"Account info error: {e}")
            return None
    
    def get_prices(self) -> List[MarketPrice]:
        """Récupère les prix actuels de tous les symboles"""
        prices = []
        try:
            if not self.prices_file.exists():
                return prices
            
            with open(self.prices_file, 'r', newline='') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    prices.append(MarketPrice(
                        symbol=row['symbol'],
                        bid=float(row['bid']),
                        ask=float(row['ask']),
                        spread=float(row['spread']),
                        time=row['time']
                    ))
        except Exception as e:
            print(f"Get prices error: {e}")
        
        return prices
    
    def get_price(self, symbol: str) -> Optional[MarketPrice]:
        """Récupère le prix d'un symbole spécifique"""
        prices = self.get_prices()
        for p in prices:
            if p.symbol == symbol:
                return p
        return None
    
    def get_open_trades(self) -> List[OpenTrade]:
        """Récupère tous les trades ouverts"""
        trades = []
        try:
            if not self.trades_file.exists():
                return trades
            
            with open(self.trades_file, 'r', newline='') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    trades.append(OpenTrade(
                        ticket=int(row['ticket']),
                        symbol=row['symbol'],
                        side=row['type'],
                        lots=float(row['lots']),
                        open_price=float(row['open_price']),
                        sl=float(row['sl']),
                        tp=float(row['tp']),
                        profit=float(row['profit']),
                        open_time=row['open_time']
                    ))
        except Exception as e:
            print(f"Get trades error: {e}")
        
        return trades
    
    def _send_command(self, command: str, symbol: str = "", side: str = "", 
                      lots: float = 0, sl: float = 0, tp: float = 0, ticket: int = 0):
        """Envoie une commande à MT4"""
        try:
            # Créer ou append au fichier de commandes
            file_exists = self.commands_file.exists()
            
            with open(self.commands_file, 'a', newline='') as f:
                writer = csv.writer(f)
                
                if not file_exists:
                    writer.writerow(['command', 'symbol', 'side', 'lots', 'sl', 'tp', 'ticket'])
                
                writer.writerow([command, symbol, side, lots, sl, tp, ticket])
            
            return True
        except Exception as e:
            print(f"Send command error: {e}")
            return False
    
    def open_trade(self, symbol: str, side: TradeSide, lots: float, 
                   sl: float = 0, tp: float = 0) -> bool:
        """
        Ouvre un nouveau trade
        
        Args:
            symbol: Paire (ex: "EURUSD")
            side: TradeSide.BUY ou TradeSide.SELL
            lots: Taille du lot (ex: 0.01)
            sl: Stop Loss (prix)
            tp: Take Profit (prix)
        """
        return self._send_command("OPEN", symbol, side.value, lots, sl, tp)
    
    def close_trade(self, ticket: int) -> bool:
        """Ferme un trade par son ticket"""
        return self._send_command("CLOSE", ticket=ticket)
    
    def modify_trade(self, ticket: int, sl: float, tp: float) -> bool:
        """Modifie le SL/TP d'un trade"""
        return self._send_command("MODIFY", sl=sl, tp=tp, ticket=ticket)
    
    def close_all_trades(self) -> int:
        """Ferme tous les trades ouverts"""
        trades = self.get_open_trades()
        closed = 0
        for trade in trades:
            if self.close_trade(trade.ticket):
                closed += 1
        return closed


# ============ EXEMPLE D'UTILISATION ============

if __name__ == "__main__":
    # Initialiser le bridge
    bridge = MT4Bridge()
    
    print("=== MT4 Python Bridge Test ===\n")
    
    # Vérifier la connexion
    if bridge.is_connected():
        print("✅ MT4 Connecté!")
        
        # Infos compte
        account = bridge.get_account_info()
        if account:
            print(f"\n💰 Balance: ${account.balance:,.2f}")
            print(f"📊 Equity: ${account.equity:,.2f}")
        
        # Prix actuels
        print("\n📈 Prix actuels:")
        for price in bridge.get_prices():
            print(f"   {price.symbol}: Bid={price.bid:.5f} Ask={price.ask:.5f}")
        
        # Trades ouverts
        trades = bridge.get_open_trades()
        print(f"\n📋 Trades ouverts: {len(trades)}")
        for trade in trades:
            print(f"   #{trade.ticket} {trade.side} {trade.symbol} {trade.lots} lots @ {trade.open_price:.5f} P/L: ${trade.profit:.2f}")
        
        # Exemple: Ouvrir un trade
        # bridge.open_trade("EURUSD", TradeSide.BUY, 0.01, sl=1.0800, tp=1.0900)
        
    else:
        print("❌ MT4 Non connecté")
        print("\n📋 Instructions:")
        print("1. Ouvrez MetaTrader 4 (Vantage)")
        print("2. Compilez PythonBridge.mq4 dans MetaEditor")
        print("3. Attachez l'EA à un graphique")
        print("4. Activez 'Allow DLL imports' dans les options de l'EA")
        print("5. Relancez ce script")
