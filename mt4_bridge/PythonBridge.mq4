//+------------------------------------------------------------------+
//|                                               PythonBridge.mq4   |
//|                                    MT4 Python Trading Bridge     |
//|                                     Pour Vantage Broker          |
//+------------------------------------------------------------------+
#property copyright "MT4 Algo Trader"
#property link      ""
#property version   "1.00"
#property strict

// Chemins des fichiers de communication
string COMMANDS_FILE = "python_commands.csv";
string PRICES_FILE = "market_prices.csv";
string TRADES_FILE = "open_trades.csv";
string HEARTBEAT_FILE = "heartbeat.txt";

// Intervalle de mise à jour (millisecondes)
int UPDATE_INTERVAL = 500;

// Symboles à surveiller
string symbols[] = {"EURUSD", "USDCHF", "GBPUSD", "USDJPY", "BTCUSD", "XAUUSD"};

//+------------------------------------------------------------------+
//| Expert initialization function                                     |
//+------------------------------------------------------------------+
int OnInit()
{
    Print("Python Bridge EA initialized");
    EventSetMillisecondTimer(UPDATE_INTERVAL);
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                   |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
    EventKillTimer();
    Print("Python Bridge EA stopped");
}

//+------------------------------------------------------------------+
//| Timer function - Main loop                                         |
//+------------------------------------------------------------------+
void OnTimer()
{
    // 1. Écrire les prix actuels
    WritePrices();
    
    // 2. Écrire les trades ouverts
    WriteOpenTrades();
    
    // 3. Écrire le heartbeat
    WriteHeartbeat();
    
    // 4. Lire et exécuter les commandes Python
    ProcessCommands();
}

//+------------------------------------------------------------------+
//| Écrire les prix de marché                                          |
//+------------------------------------------------------------------+
void WritePrices()
{
    int handle = FileOpen(PRICES_FILE, FILE_WRITE|FILE_CSV|FILE_COMMON);
    if(handle != INVALID_HANDLE)
    {
        FileWrite(handle, "symbol", "bid", "ask", "spread", "time");
        
        for(int i = 0; i < ArraySize(symbols); i++)
        {
            string sym = symbols[i];
            double bid = MarketInfo(sym, MODE_BID);
            double ask = MarketInfo(sym, MODE_ASK);
            double spread = MarketInfo(sym, MODE_SPREAD);
            
            if(bid > 0)
            {
                FileWrite(handle, sym, 
                    DoubleToString(bid, 5),
                    DoubleToString(ask, 5),
                    DoubleToString(spread, 1),
                    TimeToString(TimeCurrent(), TIME_DATE|TIME_SECONDS));
            }
        }
        FileClose(handle);
    }
}

//+------------------------------------------------------------------+
//| Écrire les trades ouverts                                          |
//+------------------------------------------------------------------+
void WriteOpenTrades()
{
    int handle = FileOpen(TRADES_FILE, FILE_WRITE|FILE_CSV|FILE_COMMON);
    if(handle != INVALID_HANDLE)
    {
        FileWrite(handle, "ticket", "symbol", "type", "lots", "open_price", 
                  "sl", "tp", "profit", "open_time");
        
        for(int i = 0; i < OrdersTotal(); i++)
        {
            if(OrderSelect(i, SELECT_BY_POS, MODE_TRADES))
            {
                string type = OrderType() == OP_BUY ? "BUY" : "SELL";
                FileWrite(handle,
                    IntegerToString(OrderTicket()),
                    OrderSymbol(),
                    type,
                    DoubleToString(OrderLots(), 2),
                    DoubleToString(OrderOpenPrice(), 5),
                    DoubleToString(OrderStopLoss(), 5),
                    DoubleToString(OrderTakeProfit(), 5),
                    DoubleToString(OrderProfit(), 2),
                    TimeToString(OrderOpenTime(), TIME_DATE|TIME_SECONDS));
            }
        }
        FileClose(handle);
    }
}

//+------------------------------------------------------------------+
//| Écrire le heartbeat                                                |
//+------------------------------------------------------------------+
void WriteHeartbeat()
{
    int handle = FileOpen(HEARTBEAT_FILE, FILE_WRITE|FILE_TXT|FILE_COMMON);
    if(handle != INVALID_HANDLE)
    {
        FileWriteString(handle, TimeToString(TimeCurrent(), TIME_DATE|TIME_SECONDS));
        FileWriteString(handle, "\n");
        FileWriteString(handle, DoubleToString(AccountBalance(), 2));
        FileWriteString(handle, "\n");
        FileWriteString(handle, DoubleToString(AccountEquity(), 2));
        FileClose(handle);
    }
}

//+------------------------------------------------------------------+
//| Traiter les commandes Python                                       |
//+------------------------------------------------------------------+
void ProcessCommands()
{
    if(!FileIsExist(COMMANDS_FILE, FILE_COMMON)) return;
    
    int handle = FileOpen(COMMANDS_FILE, FILE_READ|FILE_CSV|FILE_COMMON);
    if(handle == INVALID_HANDLE) return;
    
    // Lire l'en-tête
    if(!FileIsEnding(handle))
    {
        FileReadString(handle); // Skip header
    }
    
    while(!FileIsEnding(handle))
    {
        string command = FileReadString(handle);
        string symbol = FileReadString(handle);
        string side = FileReadString(handle);
        double lots = StringToDouble(FileReadString(handle));
        double sl = StringToDouble(FileReadString(handle));
        double tp = StringToDouble(FileReadString(handle));
        int ticket = StringToInteger(FileReadString(handle));
        
        if(command == "OPEN")
        {
            ExecuteOrder(symbol, side, lots, sl, tp);
        }
        else if(command == "CLOSE")
        {
            CloseOrder(ticket);
        }
        else if(command == "MODIFY")
        {
            ModifyOrder(ticket, sl, tp);
        }
    }
    
    FileClose(handle);
    FileDelete(COMMANDS_FILE, FILE_COMMON);
}

//+------------------------------------------------------------------+
//| Exécuter un ordre                                                  |
//+------------------------------------------------------------------+
void ExecuteOrder(string symbol, string side, double lots, double sl, double tp)
{
    int cmd = (side == "BUY") ? OP_BUY : OP_SELL;
    double price = (cmd == OP_BUY) ? MarketInfo(symbol, MODE_ASK) : MarketInfo(symbol, MODE_BID);
    
    int ticket = OrderSend(symbol, cmd, lots, price, 3, sl, tp, "PythonBridge", 12345, 0, clrGreen);
    
    if(ticket < 0)
    {
        Print("Order error: ", GetLastError());
    }
    else
    {
        Print("Order opened: ", ticket);
    }
}

//+------------------------------------------------------------------+
//| Fermer un ordre                                                    |
//+------------------------------------------------------------------+
void CloseOrder(int ticket)
{
    if(OrderSelect(ticket, SELECT_BY_TICKET))
    {
        double price = (OrderType() == OP_BUY) ? MarketInfo(OrderSymbol(), MODE_BID) : MarketInfo(OrderSymbol(), MODE_ASK);
        bool result = OrderClose(ticket, OrderLots(), price, 3, clrRed);
        
        if(!result)
        {
            Print("Close error: ", GetLastError());
        }
    }
}

//+------------------------------------------------------------------+
//| Modifier un ordre                                                  |
//+------------------------------------------------------------------+
void ModifyOrder(int ticket, double sl, double tp)
{
    if(OrderSelect(ticket, SELECT_BY_TICKET))
    {
        bool result = OrderModify(ticket, OrderOpenPrice(), sl, tp, 0, clrBlue);
        
        if(!result)
        {
            Print("Modify error: ", GetLastError());
        }
    }
}
//+------------------------------------------------------------------+
