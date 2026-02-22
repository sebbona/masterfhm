"""
MT4 Socket Server
TCP/IP Socket connection for MetaTrader 4 Expert Advisors
"""
import asyncio
import json
import logging
from typing import Dict, Set, Optional
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


class MT4SocketServer:
    """TCP Socket server for MT4 EA communication"""
    
    def __init__(self, host: str = "0.0.0.0", port: int = 9999):
        self.host = host
        self.port = port
        self.server: Optional[asyncio.Server] = None
        self.clients: Set[asyncio.StreamWriter] = set()
        self.is_running = False
        self.message_handlers: Dict[str, callable] = {}
        self.last_signals: Dict[str, dict] = {}
    
    def register_handler(self, message_type: str, handler: callable):
        """Register a message handler"""
        self.message_handlers[message_type] = handler
    
    async def start(self):
        """Start the socket server"""
        try:
            self.server = await asyncio.start_server(
                self._handle_client,
                self.host,
                self.port
            )
            self.is_running = True
            logger.info(f"MT4 Socket Server started on {self.host}:{self.port}")
            
            async with self.server:
                await self.server.serve_forever()
        except Exception as e:
            logger.error(f"Failed to start MT4 Socket Server: {e}")
            self.is_running = False
    
    async def stop(self):
        """Stop the socket server"""
        if self.server:
            self.server.close()
            await self.server.wait_closed()
            self.is_running = False
            logger.info("MT4 Socket Server stopped")
    
    async def _handle_client(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        """Handle a client connection"""
        addr = writer.get_extra_info('peername')
        logger.info(f"MT4 EA connected from {addr}")
        self.clients.add(writer)
        
        try:
            while True:
                data = await reader.read(4096)
                if not data:
                    break
                
                try:
                    message = data.decode('utf-8').strip()
                    await self._process_message(message, writer)
                except Exception as e:
                    logger.error(f"Error processing message: {e}")
                    
        except asyncio.CancelledError:
            pass
        except Exception as e:
            logger.error(f"Client error: {e}")
        finally:
            self.clients.discard(writer)
            writer.close()
            await writer.wait_closed()
            logger.info(f"MT4 EA disconnected from {addr}")
    
    async def _process_message(self, message: str, writer: asyncio.StreamWriter):
        """Process incoming message from MT4 EA"""
        try:
            data = json.loads(message)
            msg_type = data.get("type", "unknown")
            
            logger.info(f"Received MT4 message: {msg_type}")
            
            # Handle different message types
            if msg_type == "HEARTBEAT":
                response = {"type": "HEARTBEAT_ACK", "timestamp": datetime.now(timezone.utc).isoformat()}
                
            elif msg_type == "GET_SIGNAL":
                pair = data.get("pair", "EURUSD")
                signal = self.last_signals.get(pair, {"signal": "HOLD", "pair": pair})
                response = {"type": "SIGNAL", **signal}
                
            elif msg_type == "MARKET_DATA":
                # MT4 sending market data
                handler = self.message_handlers.get("MARKET_DATA")
                if handler:
                    await handler(data)
                response = {"type": "DATA_ACK", "status": "received"}
                
            elif msg_type == "TRADE_RESULT":
                # MT4 reporting trade result
                handler = self.message_handlers.get("TRADE_RESULT")
                if handler:
                    await handler(data)
                response = {"type": "TRADE_ACK", "status": "recorded"}
                
            elif msg_type == "STATUS":
                response = {
                    "type": "STATUS_RESPONSE",
                    "server_status": "ACTIVE",
                    "connected_clients": len(self.clients),
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
            
            else:
                # Call registered handler
                handler = self.message_handlers.get(msg_type)
                if handler:
                    response = await handler(data)
                else:
                    response = {"type": "ERROR", "message": f"Unknown message type: {msg_type}"}
            
            # Send response
            await self._send_message(writer, response)
            
        except json.JSONDecodeError:
            logger.error(f"Invalid JSON message: {message}")
            await self._send_message(writer, {"type": "ERROR", "message": "Invalid JSON"})
    
    async def _send_message(self, writer: asyncio.StreamWriter, data: dict):
        """Send message to a client"""
        try:
            message = json.dumps(data) + "\n"
            writer.write(message.encode('utf-8'))
            await writer.drain()
        except Exception as e:
            logger.error(f"Error sending message: {e}")
    
    async def broadcast_signal(self, signal: dict):
        """Broadcast signal to all connected MT4 EAs"""
        pair = signal.get("pair", "UNKNOWN")
        self.last_signals[pair] = signal
        
        message = {"type": "SIGNAL", **signal}
        
        for writer in list(self.clients):
            try:
                await self._send_message(writer, message)
            except Exception as e:
                logger.error(f"Error broadcasting to client: {e}")
                self.clients.discard(writer)
        
        logger.info(f"Broadcasted signal to {len(self.clients)} clients: {pair} {signal.get('signal', 'UNKNOWN')}")
    
    def get_status(self) -> dict:
        """Get server status"""
        return {
            "is_running": self.is_running,
            "host": self.host,
            "port": self.port,
            "connected_clients": len(self.clients)
        }


# Global instance
mt4_socket_server = MT4SocketServer()
