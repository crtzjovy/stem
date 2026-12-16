/* MetaTrader 5 course: lessons 57-64 */
L(57,{lead:"MetaTrader 5 (MT5) is a free trading platform. Your broker supplies the account and the prices; MT5 is the screen you work in.",blocks:[
["h","Three things people mix up"],
["cards",[["Platform","MetaTrader 5: the charts and order buttons."],["Broker","Holds your money, sets spreads and fills your orders."],["Server","The broker's address you choose when signing in, often one for demo and one for real."]]],
["h","Open a demo account first"],
["steps",[["","Pick a broker","Check that a financial regulator licenses it before giving it any money."],["","Create a demo account","The broker gives you a login number, a password and a server name."],["","Sign in","In Nector open the MetaTrader 5 tab, then connect with those three details."],["","Check the label","Make sure the account and server say Demo before you press any Buy or Sell button."]]],
["note","An MT5 demo and an MT5 real account look almost the same. Check which one you are on every time."],
["mist",["Choosing the wrong server and thinking the password is wrong.","Practising with a demo balance far bigger than the money you would really use.","Giving your MT5 password to someone who offers to trade for you."]],
["key",["MT5 is the tool, not the broker.","You need login, password and server.","Stay on demo until you have a tested plan."]]]});

L(58,{lead:"Find your way around: the symbol list, the chart and your account area.",blocks:[
["table",["Area","What it shows"],[["Market Watch / Quotes","Symbols with Bid and Ask prices."],["Chart","Price of the chosen symbol."],["Trade","Balance, equity, margin and open positions."],["History","Closed trades and deposits."]]],
["h","Add the pairs you follow"],
["p","Search the symbol list for the pair and add it. Some brokers put a suffix on names, for example <b>EURUSDm</b> or <b>EURUSD.a</b>. Use your broker's spelling."],
["h","Bid, Ask and spread"],
["ex","Bid 1.08500 and Ask 1.08512. The spread is 0.00012, which is 1.2 pips. A buy opens at the Ask and closes at the Bid, so it starts slightly in loss."],
["note","With five decimal places, the last digit is a point (a tenth of a pip). 10 points = 1 pip. MT5 often measures distances in points."],
["key",["Add only the symbols you trade.","Check the spread before entering.","Points are not pips."]]]});

L(59,{lead:"Read the chart: candles, timeframes and a few indicators.",blocks:[
["p","MT5 timeframes run from <b>M1</b> (one minute) through H1 and D1 to <b>MN</b> (one month). Each candle covers one period."],
["table",["Code","One candle is"],[["M1 / M5 / M15","1, 5 or 15 minutes"],["H1 / H4","1 or 4 hours"],["D1 / W1 / MN","A day, week or month"]]],
["steps",[["","Start high","Look at H4 or D1 to see the main direction."],["","Mark levels","Note obvious support and resistance."],["","Drop down","Use M15 or H1 to time the entry."]]],
["h","Indicators"],
["p","Add a Moving Average to see trend, or RSI to see momentum, from the indicators menu. Two that you understand are better than eight you do not."],
["mist",["Judging the whole market from the M1 chart.","Adding indicators until one agrees with what you already want."]],
["key",["Higher timeframe for direction, lower for entry.","Keep the chart clean."]]]});

L(60,{lead:"A market order opens a position now, at the best price available.",blocks:[
["steps",[["","Choose the symbol","Check the name and the chart."],["","Open New Order","The order window shows volume, Stop Loss and Take Profit."],["","Set the volume","Volume is in lots. 0.01 is a micro lot."],["","Set Stop Loss and Take Profit","Enter the prices before you send."],["","Press Buy or Sell","Buy if you expect the price to rise, Sell if you expect it to fall."],["","Confirm","The position appears in the Trade area."]]],
["table",["Volume on EURUSD","Units","About 1 pip is worth"],[["1.00","100,000","$10"],["0.10","10,000","$1"],["0.01","1,000","$0.10"]]],
["note","One-click trading sends the order as soon as you press Buy or Sell, with no confirmation. Leave it off while learning."],
["mist",["Typing 1.00 when you meant 0.01: a position 100 times too big.","Sending the order without a Stop Loss."]],
["key",["Check symbol, direction and volume.","Set the stop before sending."]]]});

L(61,{lead:"A pending order waits and opens only if the price reaches your level.",blocks:[
["table",["Order","Placed","You expect"],[["Buy Limit","Below current price","A dip, then a rise"],["Sell Limit","Above current price","A rally, then a fall"],["Buy Stop","Above current price","A breakout upwards"],["Sell Stop","Below current price","A breakdown"],["Buy Stop Limit","Trigger above","After the trigger, a Buy Limit is placed lower"],["Sell Stop Limit","Trigger below","After the trigger, a Sell Limit is placed higher"]]],
["ex","EURUSD is at 1.0850. You want to buy only if it falls to support at 1.0820: place a <b>Buy Limit</b> at 1.0820, Stop Loss 1.0800, Take Profit 1.0860. The risk is 20 pips and the target 40."],
["p","You can give a pending order an expiry so an old idea does not trigger later."],
["mist",["Mixing up Limit (better price) with Stop (price moving further).","Forgetting an order that is still waiting."]],
["key",["Limit: enter at a better price.","Stop: enter when price breaks a level.","Delete orders you no longer want."]]]});

L(62,{lead:"Stop Loss limits the loss, Take Profit closes at your target, and volume decides how much money is at stake.",blocks:[
["table",["Position","Stop Loss goes","Take Profit goes"],[["Buy","Below entry","Above entry"],["Sell","Above entry","Below entry"]]],
["h","Choose the volume from the risk"],
["p","<b>Lots = money at risk ÷ (stop in pips × value of 1 pip for 1 lot)</b>"],
["ex","Balance $1,000, risk 1% = $10. Stop 20 pips on EURUSD, 1 pip = $10 per lot. Lots = 10 ÷ (20 × 10) = <b>0.05</b>. Nector's Calculator tab does this for you."],
["p","A trailing stop follows the price as a trade moves your way. It is not available in every version of MT5, and in the desktop version it works only while the platform is running."],
["note","A Stop Loss can be filled at a worse price than you set when the market jumps, for example around major news or after a weekend."],
["mist",["Moving the stop further away to avoid being closed.","Using the same lot size for a 10 pip stop and a 100 pip stop."]],
["key",["Decide the stop first, then the volume.","Risk a small, fixed share of the account."]]]});

L(63,{lead:"Manage open positions and know what the account numbers mean.",blocks:[
["table",["Word","Meaning"],[["Balance","Money after closed trades."],["Equity","Balance plus or minus open profit and loss."],["Margin","Money set aside to hold open positions."],["Free margin","Equity minus margin."],["Margin level","Equity ÷ margin × 100%."]]],
["ex","Balance $1,000. An open trade is down $100 and uses $200 margin. Equity is $900, free margin $700, margin level 450%."],
["h","Change or close a trade"],
["p","Select the position in the Trade area to <b>modify</b> Stop Loss and Take Profit or to <b>close</b> it. Closed trades move to History."],
["note","If margin level falls to the broker's limit, the broker starts closing positions for you (stop out). Check what that limit is."],
["mist",["Watching balance and ignoring equity.","Opening more trades to win back a loss."]],
["key",["Equity shows where you really stand.","Know your broker's margin call and stop out levels.","Review History every week."]]]});

L(64,{lead:"Use Nector's signals with MT5, safely.",blocks:[
["p","Nector scans with Twelve Data prices and sends GET READY, then ENTER NOW or CANCELLED. It never places a trade, and your broker's prices can differ slightly."],
["steps",[["","Tick pairs","Open the MetaTrader 5 tab and press Pairs."],["","Start Auto","Keep Nector open with the screen on."],["","On GET READY","Open the symbol and set volume. Do not trade yet."],["","On ENTER NOW","Check the price and spread, then set Stop Loss and Take Profit with the order."],["","Record it","Press Won or Lost afterwards."]]],
["note","A signal is only a direction. It gives no stop, target or lot size, and it is not proof a trade will win. MT5 trades have no fixed expiry, so decide your exit before you enter."],
["key",["Demo first.","Plan stop, target and volume yourself.","Judge signals by many recorded results, not a few."]]]});
