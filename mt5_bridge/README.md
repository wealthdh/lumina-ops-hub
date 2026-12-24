# CoinExx MT5 → Lumina Ops Hub Bridge

**Run this on your Windows PC to connect live MT5 data to the dashboard.**

---

## Quick Setup (5 minutes)

### 1. Install Python + MetaTrader5 library
```bash
pip install MetaTrader5 supabase schedule python-dotenv requests
```

### 2. Find your MT5 Account Number
- Open MetaTrader 5
- Go to **File → Open Account**
- Note your **numeric account number** (e.g. `123456789`)
- This is different from your email login

### 3. Put your credentials in a local `.env` file
Copy `.env.example` to `.env` in this folder and fill it in. `.env` is git-ignored, so it
never reaches GitHub. Never write passwords or keys into `coinexx_sync.py` itself.

- `MT5_LOGIN` / `MT5_PASSWORD` / `MT5_SERVER`: leave `MT5_LOGIN=0` to use the account already
  open in the MT5 terminal (then no MT5 password is needed).
- `SUPABASE_URL` / `SUPABASE_ANON_KEY`: from Supabase, Project Settings > API.
- `BRIDGE_API_KEY`: a long random value. Every call to the local REST bridge
  (`http://127.0.0.1:8080`) must send it in the `X-LP-Api-Key` header, otherwise it is refused.
- `BRIDGE_EMAIL` / `BRIDGE_PASSWORD`: your Ops Hub dashboard login. The bridge signs in as you,
  so database security rules apply and no service key is ever stored on this PC.

### 4. Test the connection
```bash
python coinexx_sync.py --test
```
Expected output:
```
✓ Connection OK
  Account:  #123456789
  Server:   CoinExx-Live
  Balance:  $49,880.32
  Equity:   $49,880.32
```

### 5. Start the live bridge
```bash
python coinexx_sync.py
```

The bridge will:
- Sync your account every **10 seconds** to Supabase
- Write hourly **equity curve snapshots**
- Start a **REST API on port 8080** for the web app

---

## What gets synced

| Table | Data | Frequency |
|-------|------|-----------|
| `mt5_accounts` | Balance, equity, PnL | Every 10s |
| `mt5_trades` | Open positions | Every 10s |
| `mt5_snapshots` | Equity curve history | Every hour |

---

## Run as a Windows Service (always-on)

Install NSSM (Non-Sucking Service Manager):
```bash
# Download from https://nssm.cc/download
nssm install LuminaMT5Bridge "python" "C:\path\to\coinexx_sync.py"
nssm start LuminaMT5Bridge
```

Or use Task Scheduler to run on Windows startup.

---

## Troubleshooting

**"MT5 login failed"**
- Make sure MetaTrader 5 is running and open
- Check your account number (numeric, not email)
- Server name: `CoinExx-Live` (live) or `CoinExx-Demo` (demo)

**"No data in dashboard"**
- Verify Supabase USER_ID matches your login UUID
- Check `mt5_bridge.log` for errors

**Web app shows cached data**
- The dashboard falls back to Supabase cache automatically
- As long as the bridge writes data, the web app will show it
