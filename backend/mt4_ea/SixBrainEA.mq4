//+------------------------------------------------------------------+
//|                                              SixBrainEA.mq4      |
//|                        Six Brain AI Trading System               |
//|                      Python Socket Connection EA                 |
//+------------------------------------------------------------------+
#property copyright "Six Brain AI Trading System"
#property link      ""
#property version   "1.0"
#property strict

// Input parameters
input string   ServerHost = "127.0.0.1";     // Python Server Host
input int      ServerPort = 9999;             // Python Server Port
input double   DefaultLotSize = 0.1;          // Default Lot Size
input int      Slippage = 3;                  // Maximum Slippage
input int      MagicNumber = 123456;          // Magic Number
input bool     AutoTrade = true;              // Enable Auto Trading
input int      HeartbeatInterval = 30;        // Heartbeat Interval (seconds)

// Global variables
int socket = INVALID_HANDLE;
datetime lastHeartbeat = 0;
bool isConnected = false;
string lastSignal = "";
string currentPair = "";

//+------------------------------------------------------------------+
//| Expert initialization function                                     |
//+------------------------------------------------------------------+
int OnInit()
{
   currentPair = Symbol();
   
   // Initialize socket connection
   if(!ConnectToServer())
   {
      Print("Warning: Could not connect to Python server at ", ServerHost, ":", ServerPort);
      Print("EA will continue and retry connection...");
   }
   
   // Set timer for heartbeat
   EventSetTimer(HeartbeatInterval);
   
   Print("Six Brain EA initialized for ", currentPair);
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                   |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   DisconnectFromServer();
   Print("Six Brain EA deinitialized. Reason: ", reason);
}

//+------------------------------------------------------------------+
//| Expert tick function                                               |
//+------------------------------------------------------------------+
void OnTick()
{
   // Check connection
   if(!isConnected)
   {
      ConnectToServer();
      return;
   }
   
   // Send market data to Python server
   SendMarketData();
   
   // Request and process signals
   if(AutoTrade)
   {
      RequestSignal();
   }
}

//+------------------------------------------------------------------+
//| Timer function for heartbeat                                       |
//+------------------------------------------------------------------+
void OnTimer()
{
   if(isConnected)
   {
      SendHeartbeat();
   }
   else
   {
      ConnectToServer();
   }
}

//+------------------------------------------------------------------+
//| Connect to Python server                                           |
//+------------------------------------------------------------------+
bool ConnectToServer()
{
   if(isConnected) return true;
   
   socket = SocketCreate();
   if(socket == INVALID_HANDLE)
   {
      Print("Error creating socket: ", GetLastError());
      return false;
   }
   
   if(!SocketConnect(socket, ServerHost, ServerPort, 5000))
   {
      Print("Error connecting to server: ", GetLastError());
      SocketClose(socket);
      socket = INVALID_HANDLE;
      return false;
   }
   
   isConnected = true;
   Print("Connected to Python server at ", ServerHost, ":", ServerPort);
   
   // Send initial status
   SendStatus();
   
   return true;
}

//+------------------------------------------------------------------+
//| Disconnect from Python server                                      |
//+------------------------------------------------------------------+
void DisconnectFromServer()
{
   if(socket != INVALID_HANDLE)
   {
      SocketClose(socket);
      socket = INVALID_HANDLE;
   }
   isConnected = false;
   Print("Disconnected from Python server");
}

//+------------------------------------------------------------------+
//| Send message to server                                             |
//+------------------------------------------------------------------+
bool SendMessage(string message)
{
   if(!isConnected || socket == INVALID_HANDLE) return false;
   
   uchar data[];
   StringToCharArray(message + "\n", data);
   
   int sent = SocketSend(socket, data, ArraySize(data) - 1);
   if(sent <= 0)
   {
      Print("Error sending message: ", GetLastError());
      isConnected = false;
      return false;
   }
   
   return true;
}

//+------------------------------------------------------------------+
//| Receive message from server                                        |
//+------------------------------------------------------------------+
string ReceiveMessage()
{
   if(!isConnected || socket == INVALID_HANDLE) return "";
   
   uchar response[];
   string result = "";
   
   // Wait for response with timeout
   uint timeout = GetTickCount() + 5000;
   
   while(GetTickCount() < timeout)
   {
      uint len = SocketIsReadable(socket);
      if(len > 0)
      {
         int received = SocketRead(socket, response, len, 1000);
         if(received > 0)
         {
            result = CharArrayToString(response);
            break;
         }
      }
      Sleep(10);
   }
   
   return result;
}

//+------------------------------------------------------------------+
//| Send heartbeat to server                                           |
//+------------------------------------------------------------------+
void SendHeartbeat()
{
   string message = "{\"type\":\"HEARTBEAT\",\"timestamp\":\"" + TimeToString(TimeCurrent()) + "\"}";
   
   if(SendMessage(message))
   {
      string response = ReceiveMessage();
      if(StringLen(response) > 0)
      {
         lastHeartbeat = TimeCurrent();
      }
   }
}

//+------------------------------------------------------------------+
//| Send status to server                                              |
//+------------------------------------------------------------------+
void SendStatus()
{
   string message = "{\"type\":\"STATUS\",\"pair\":\"" + currentPair + "\",\"account\":\"" + IntegerToString(AccountNumber()) + "\"}";
   SendMessage(message);
   ReceiveMessage();
}

//+------------------------------------------------------------------+
//| Send market data to server                                         |
//+------------------------------------------------------------------+
void SendMarketData()
{
   double bid = MarketInfo(currentPair, MODE_BID);
   double ask = MarketInfo(currentPair, MODE_ASK);
   double spread = MarketInfo(currentPair, MODE_SPREAD);
   double high = iHigh(currentPair, PERIOD_D1, 0);
   double low = iLow(currentPair, PERIOD_D1, 0);
   double volume = iVolume(currentPair, PERIOD_D1, 0);
   
   string message = StringFormat(
      "{\"type\":\"MARKET_DATA\",\"pair\":\"%s\",\"bid\":%.5f,\"ask\":%.5f,\"spread\":%.1f,\"high\":%.5f,\"low\":%.5f,\"volume\":%.0f}",
      currentPair, bid, ask, spread, high, low, volume
   );
   
   SendMessage(message);
   ReceiveMessage();
}

//+------------------------------------------------------------------+
//| Request signal from server                                         |
//+------------------------------------------------------------------+
void RequestSignal()
{
   string message = "{\"type\":\"GET_SIGNAL\",\"pair\":\"" + currentPair + "\"}";
   
   if(!SendMessage(message)) return;
   
   string response = ReceiveMessage();
   if(StringLen(response) == 0) return;
   
   // Parse signal response
   ProcessSignalResponse(response);
}

//+------------------------------------------------------------------+
//| Process signal response from server                                |
//+------------------------------------------------------------------+
void ProcessSignalResponse(string response)
{
   // Extract signal type
   string signal = ExtractJsonValue(response, "signal");
   if(signal == "" || signal == "HOLD") return;
   
   // Extract trade parameters
   double price = StringToDouble(ExtractJsonValue(response, "price"));
   double tp = StringToDouble(ExtractJsonValue(response, "take_profit"));
   double sl = StringToDouble(ExtractJsonValue(response, "stop_loss"));
   double lots = StringToDouble(ExtractJsonValue(response, "lot_size"));
   double confidence = StringToDouble(ExtractJsonValue(response, "confidence"));
   
   // Skip if low confidence
   if(confidence < 60) return;
   
   // Skip if same signal
   if(signal == lastSignal) return;
   lastSignal = signal;
   
   // Use default lot size if not specified
   if(lots <= 0) lots = DefaultLotSize;
   
   // Execute trade
   if(signal == "BUY")
   {
      ExecuteBuy(lots, sl, tp);
   }
   else if(signal == "SELL")
   {
      ExecuteSell(lots, sl, tp);
   }
}

//+------------------------------------------------------------------+
//| Execute BUY order                                                  |
//+------------------------------------------------------------------+
void ExecuteBuy(double lots, double sl, double tp)
{
   // Close any existing SELL orders for this pair
   CloseOrdersByType(OP_SELL);
   
   // Check if we already have a BUY order
   if(HasOpenOrder(OP_BUY)) return;
   
   double price = Ask;
   
   int ticket = OrderSend(
      currentPair,
      OP_BUY,
      lots,
      price,
      Slippage,
      sl,
      tp,
      "SixBrain BUY",
      MagicNumber,
      0,
      clrGreen
   );
   
   if(ticket > 0)
   {
      Print("BUY order executed: Ticket=", ticket, " Price=", price, " SL=", sl, " TP=", tp);
      ReportTradeResult("BUY", ticket, price, sl, tp, lots);
   }
   else
   {
      Print("BUY order failed: Error=", GetLastError());
   }
}

//+------------------------------------------------------------------+
//| Execute SELL order                                                 |
//+------------------------------------------------------------------+
void ExecuteSell(double lots, double sl, double tp)
{
   // Close any existing BUY orders for this pair
   CloseOrdersByType(OP_BUY);
   
   // Check if we already have a SELL order
   if(HasOpenOrder(OP_SELL)) return;
   
   double price = Bid;
   
   int ticket = OrderSend(
      currentPair,
      OP_SELL,
      lots,
      price,
      Slippage,
      sl,
      tp,
      "SixBrain SELL",
      MagicNumber,
      0,
      clrRed
   );
   
   if(ticket > 0)
   {
      Print("SELL order executed: Ticket=", ticket, " Price=", price, " SL=", sl, " TP=", tp);
      ReportTradeResult("SELL", ticket, price, sl, tp, lots);
   }
   else
   {
      Print("SELL order failed: Error=", GetLastError());
   }
}

//+------------------------------------------------------------------+
//| Check if we have an open order of specified type                   |
//+------------------------------------------------------------------+
bool HasOpenOrder(int orderType)
{
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      if(OrderSelect(i, SELECT_BY_POS, MODE_TRADES))
      {
         if(OrderSymbol() == currentPair && OrderMagicNumber() == MagicNumber && OrderType() == orderType)
         {
            return true;
         }
      }
   }
   return false;
}

//+------------------------------------------------------------------+
//| Close orders by type                                               |
//+------------------------------------------------------------------+
void CloseOrdersByType(int orderType)
{
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      if(OrderSelect(i, SELECT_BY_POS, MODE_TRADES))
      {
         if(OrderSymbol() == currentPair && OrderMagicNumber() == MagicNumber && OrderType() == orderType)
         {
            double closePrice = (orderType == OP_BUY) ? Bid : Ask;
            OrderClose(OrderTicket(), OrderLots(), closePrice, Slippage, clrYellow);
         }
      }
   }
}

//+------------------------------------------------------------------+
//| Report trade result to server                                      |
//+------------------------------------------------------------------+
void ReportTradeResult(string type, int ticket, double price, double sl, double tp, double lots)
{
   string message = StringFormat(
      "{\"type\":\"TRADE_RESULT\",\"trade_type\":\"%s\",\"ticket\":%d,\"pair\":\"%s\",\"price\":%.5f,\"sl\":%.5f,\"tp\":%.5f,\"lots\":%.2f}",
      type, ticket, currentPair, price, sl, tp, lots
   );
   
   SendMessage(message);
   ReceiveMessage();
}

//+------------------------------------------------------------------+
//| Extract value from JSON string                                     |
//+------------------------------------------------------------------+
string ExtractJsonValue(string json, string key)
{
   string searchKey = "\"" + key + "\":";
   int keyPos = StringFind(json, searchKey);
   
   if(keyPos < 0) return "";
   
   int valueStart = keyPos + StringLen(searchKey);
   
   // Skip whitespace
   while(valueStart < StringLen(json) && StringGetCharacter(json, valueStart) == ' ')
      valueStart++;
   
   // Check if value is a string (starts with ")
   if(StringGetCharacter(json, valueStart) == '"')
   {
      valueStart++;
      int valueEnd = StringFind(json, "\"", valueStart);
      if(valueEnd < 0) return "";
      return StringSubstr(json, valueStart, valueEnd - valueStart);
   }
   
   // Numeric value
   int valueEnd = valueStart;
   while(valueEnd < StringLen(json))
   {
      int c = StringGetCharacter(json, valueEnd);
      if(c == ',' || c == '}' || c == ' ' || c == '\n') break;
      valueEnd++;
   }
   
   return StringSubstr(json, valueStart, valueEnd - valueStart);
}
//+------------------------------------------------------------------+
