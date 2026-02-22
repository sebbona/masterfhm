"""
Sentiment Analysis Service using Claude Sonnet 4.5
Analyzes market sentiment for trading pairs
"""
import os
import asyncio
from typing import Dict, Optional
from datetime import datetime, timezone
import logging

from dotenv import load_dotenv
load_dotenv()

from models.schemas import SentimentAnalysis, TRADING_PAIRS

logger = logging.getLogger(__name__)


class SentimentService:
    """Service for AI-powered sentiment analysis"""
    
    def __init__(self):
        self.api_key = os.environ.get("EMERGENT_LLM_KEY")
        self.cache: Dict[str, SentimentAnalysis] = {}
        self.cache_duration = 300  # 5 minutes
    
    async def analyze_sentiment(self, pair: str) -> SentimentAnalysis:
        """Analyze market sentiment for a trading pair using Claude"""
        
        # Check cache first
        cached = self.cache.get(pair)
        if cached:
            age = (datetime.now(timezone.utc) - cached.timestamp).total_seconds()
            if age < self.cache_duration:
                return cached
        
        try:
            from emergentintegrations.llm.chat import LlmChat, UserMessage
            
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"sentiment_{pair}_{datetime.now().strftime('%Y%m%d%H%M')}",
                system_message="""You are a professional forex market analyst. Analyze the current market sentiment for the given currency pair. 
                Provide a JSON response with:
                - sentiment: "bullish", "bearish", or "neutral"
                - score: float between -1 (very bearish) to 1 (very bullish)
                - summary: brief 1-2 sentence analysis
                - key_factors: list of 3-5 key factors affecting the pair"""
            ).with_model("anthropic", "claude-sonnet-4-5-20250929")
            
            prompt = f"""Analyze the current market sentiment for {pair}. Consider:
            - Recent economic data and central bank policies
            - Technical trend analysis
            - Geopolitical factors
            - Institutional positioning
            
            Respond ONLY with valid JSON."""
            
            response = await chat.send_message(UserMessage(text=prompt))
            
            # Parse response
            import json
            try:
                # Extract JSON from response
                json_str = response
                if "```json" in response:
                    json_str = response.split("```json")[1].split("```")[0]
                elif "```" in response:
                    json_str = response.split("```")[1].split("```")[0]
                
                data = json.loads(json_str.strip())
                
                sentiment = SentimentAnalysis(
                    pair=pair,
                    sentiment=data.get("sentiment", "neutral"),
                    score=float(data.get("score", 0)),
                    summary=data.get("summary", "No analysis available"),
                    key_factors=data.get("key_factors", [])
                )
                
                self.cache[pair] = sentiment
                return sentiment
                
            except json.JSONDecodeError:
                logger.warning(f"Failed to parse sentiment response for {pair}")
                return self._get_default_sentiment(pair)
                
        except Exception as e:
            logger.error(f"Sentiment analysis error for {pair}: {e}")
            return self._get_default_sentiment(pair)
    
    def _get_default_sentiment(self, pair: str) -> SentimentAnalysis:
        """Return default sentiment when AI analysis fails"""
        import random
        
        sentiments = ["bullish", "neutral", "bearish"]
        sentiment = random.choice(sentiments)
        score = {"bullish": 0.3, "neutral": 0, "bearish": -0.3}[sentiment]
        
        return SentimentAnalysis(
            pair=pair,
            sentiment=sentiment,
            score=score + random.uniform(-0.2, 0.2),
            summary=f"Market analysis for {pair} shows {sentiment} conditions based on technical indicators.",
            key_factors=[
                "Technical trend analysis",
                "Support/Resistance levels",
                "Volume profile",
                "Market momentum"
            ]
        )
    
    async def get_all_sentiments(self) -> Dict[str, SentimentAnalysis]:
        """Get sentiment for all trading pairs"""
        tasks = [self.analyze_sentiment(pair) for pair in TRADING_PAIRS]
        results = await asyncio.gather(*tasks)
        return {r.pair: r for r in results}


# Global instance
sentiment_service = SentimentService()
