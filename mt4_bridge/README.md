# 🔧 Guide de Configuration MT4 Bridge - Vantage

## Prérequis
- MetaTrader 4 installé (Vantage)
- Compte de trading Vantage (démo ou réel)
- Python 3.8+

---

## Étape 1: Installation de l'Expert Advisor (EA)

### 1.1 Localiser le dossier MT4
Ouvrez MT4, puis: **Fichier → Ouvrir le dossier de données**

Le chemin ressemble à:
```
C:\Users\[VotreNom]\AppData\Roaming\MetaQuotes\Terminal\[ID_UNIQUE]\
```

### 1.2 Copier l'EA
Copiez le fichier `PythonBridge.mq4` dans:
```
MQL4\Experts\
```

### 1.3 Compiler l'EA
1. Dans MT4: **Outils → MetaQuotes Language Editor**
2. Ouvrez `PythonBridge.mq4`
3. Cliquez sur **Compiler** (ou F7)
4. Vérifiez qu'il n'y a pas d'erreurs

---

## Étape 2: Configuration de MT4

### 2.1 Activer le trading automatique
1. **Outils → Options → Expert Advisors**
2. Cochez:
   - ✅ Autoriser le trading automatique
   - ✅ Autoriser les imports DLL
   - ✅ Autoriser les imports de bibliothèques externes

### 2.2 Attacher l'EA à un graphique
1. Ouvrez un graphique (n'importe quelle paire)
2. **Navigateur → Expert Advisors → PythonBridge**
3. Glissez-déposez sur le graphique
4. Dans la fenêtre popup:
   - Onglet **Commun**: ✅ Autoriser le trading automatique
   - Onglet **Entrées**: Configurez si nécessaire
5. Cliquez **OK**

### 2.3 Vérifier l'activation
- Un smiley 😊 doit apparaître en haut à droite du graphique
- Si c'est un 😞, vérifiez les options de trading automatique

---

## Étape 3: Configuration Python

### 3.1 Installer les dépendances
```bash
pip install pandas numpy
```

### 3.2 Configurer le chemin
Modifiez `mt4_client.py` si votre chemin MT4 est différent:

```python
# Par défaut (Windows)
bridge = MT4Bridge()

# Ou spécifiez le chemin
bridge = MT4Bridge(r"C:\Users\VotreNom\AppData\Roaming\MetaQuotes\Terminal\Common\Files")
```

---

## Étape 4: Test de connexion

```bash
python mt4_client.py
```

Résultat attendu:
```
=== MT4 Python Bridge Test ===

✅ MT4 Connecté!

💰 Balance: $10,000.00
📊 Equity: $10,000.00

📈 Prix actuels:
   EURUSD: Bid=1.08500 Ask=1.08520
   GBPUSD: Bid=1.26500 Ask=1.26520
   ...
```

---

## Étape 5: Intégration avec l'Application Web

Pour connecter le dashboard web au vrai MT4:

### 5.1 Modifier server.py
Remplacez les données simulées par le client MT4:

```python
from mt4_bridge.mt4_client import MT4Bridge, TradeSide

# Initialiser le bridge
mt4 = MT4Bridge()

@api_router.get("/market/prices")
async def get_market_prices():
    if mt4.is_connected():
        prices = mt4.get_prices()
        return [{"symbol": p.symbol, "bid": p.bid, "ask": p.ask, "spread": p.spread} for p in prices]
    else:
        # Fallback aux données simulées
        return simulated_prices()
```

---

## Dépannage

### L'EA ne démarre pas
- Vérifiez que le trading automatique est activé (bouton en haut de MT4)
- Vérifiez les logs: **Affichage → Journal des experts**

### "MT4 Non connecté" dans Python
- Assurez-vous que l'EA est actif (smiley visible)
- Vérifiez le chemin des fichiers
- Attendez quelques secondes après le démarrage de l'EA

### Erreurs d'ordres
- Vérifiez la taille de lot minimale de votre broker
- Vérifiez les heures de trading
- Consultez les logs MT4

---

## Structure des fichiers de communication

| Fichier | Direction | Contenu |
|---------|-----------|---------|
| `market_prices.csv` | MT4 → Python | Prix bid/ask actuels |
| `open_trades.csv` | MT4 → Python | Positions ouvertes |
| `heartbeat.txt` | MT4 → Python | Balance, équité, timestamp |
| `python_commands.csv` | Python → MT4 | Ordres à exécuter |

---

## Avertissement ⚠️

**Trading sur compte réel:**
- Testez toujours sur un compte DÉMO d'abord
- Le trading automatique comporte des risques
- Surveillez régulièrement vos positions
- Définissez toujours des Stop Loss

---

## Support

Pour les problèmes liés au broker Vantage:
- Support Vantage: https://www.vantagemarkets.com/support
- Documentation MT4: https://www.metatrader4.com/en/trading-platform/help
