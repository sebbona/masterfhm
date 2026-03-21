"""
E.V.E AI Assistant - Finance Providers Base
Architecture modulaire pour ajouter facilement de nouveaux providers
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)


# ============================================================
# Models Partagés
# ============================================================

class CryptoQuote(BaseModel):
    """Quote crypto standard"""
    symbol: str
    name: Optional[str] = None
    price_usd: float
    change_24h: float
    market_cap: Optional[float] = None
    volume_24h: Optional[float] = None
    rank: Optional[int] = None
    provider: str = "unknown"


class StockQuote(BaseModel):
    """Quote action standard"""
    symbol: str
    name: Optional[str] = None
    price: float
    change: float
    change_percent: float
    high: Optional[float] = None
    low: Optional[float] = None
    open: Optional[float] = None
    previous_close: Optional[float] = None
    volume: Optional[int] = None
    market_cap: Optional[float] = None
    provider: str = "unknown"


class MarketOverview(BaseModel):
    """Aperçu global du marché"""
    total_market_cap: Optional[float] = None
    total_volume_24h: Optional[float] = None
    btc_dominance: Optional[float] = None
    market_change_24h: Optional[float] = None
    provider: str = "unknown"


# ============================================================
# Classe de Base pour les Providers
# ============================================================

class FinanceProvider(ABC):
    """
    Classe de base abstraite pour tous les providers de données financières.
    Pour ajouter un nouveau provider:
    1. Créer une nouvelle classe qui hérite de FinanceProvider
    2. Implémenter les méthodes requises
    3. Enregistrer le provider dans PROVIDERS dict
    """
    
    name: str = "base"
    supports_crypto: bool = False
    supports_stocks: bool = False
    requires_api_key: bool = False
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key
        self._cache: Dict[str, Any] = {}
        self._cache_time: Dict[str, float] = {}
        self.cache_duration = 60  # seconds
    
    def get_cached(self, key: str) -> Optional[Any]:
        """Récupérer données du cache si valides"""
        if key in self._cache and key in self._cache_time:
            if (datetime.now(timezone.utc).timestamp() - self._cache_time[key]) < self.cache_duration:
                return self._cache[key]
        return None
    
    def set_cached(self, key: str, data: Any):
        """Mettre en cache les données"""
        self._cache[key] = data
        self._cache_time[key] = datetime.now(timezone.utc).timestamp()
    
    @abstractmethod
    async def get_crypto_quote(self, symbol: str) -> Optional[CryptoQuote]:
        """Obtenir une quote crypto"""
        pass
    
    @abstractmethod
    async def get_top_cryptos(self, limit: int = 10) -> List[CryptoQuote]:
        """Obtenir les top cryptos"""
        pass
    
    @abstractmethod
    async def get_stock_quote(self, symbol: str) -> Optional[StockQuote]:
        """Obtenir une quote action"""
        pass
    
    @abstractmethod
    async def get_market_overview(self) -> Optional[MarketOverview]:
        """Obtenir l'aperçu global du marché"""
        pass
    
    @abstractmethod
    async def search(self, query: str) -> List[Dict[str, Any]]:
        """Rechercher des symboles"""
        pass
    
    async def health_check(self) -> bool:
        """Vérifier si le provider est disponible"""
        return True


# ============================================================
# Registry des Providers
# ============================================================

# Ce dictionnaire sera rempli automatiquement par les imports
PROVIDERS: Dict[str, type] = {}


def register_provider(provider_class: type):
    """Décorateur pour enregistrer automatiquement un provider"""
    PROVIDERS[provider_class.name] = provider_class
    return provider_class


def get_provider(name: str, api_key: Optional[str] = None) -> Optional[FinanceProvider]:
    """Obtenir une instance d'un provider par son nom"""
    if name in PROVIDERS:
        return PROVIDERS[name](api_key=api_key)
    return None


def list_providers() -> List[Dict[str, Any]]:
    """Lister tous les providers disponibles"""
    return [
        {
            "name": name,
            "supports_crypto": cls.supports_crypto,
            "supports_stocks": cls.supports_stocks,
            "requires_api_key": cls.requires_api_key
        }
        for name, cls in PROVIDERS.items()
    ]
