import { DurableObject } from "cloudflare:workers";

export default {
  async fetch(request, env) {
    if (request.headers.get("Upgrade") === "websocket") {
      const stub = env.BOLLINGER_DO.get(env.BOLLINGER_DO.idFromName("global"));
      return stub.fetch(request);
    }
    return new Response("WebSocket: wss://takeprofit.simotizi255.workers.dev", { status: 200 });
  },
};

export class BollingerDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.lastJsonString = null;
  }

  async fetch(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    if (this.lastJsonString) server.send(this.lastJsonString);

    // Muhimu: Hakikisha alarm imeanza (kuzuia kuweka mara kwa mara)
    const current = await this.ctx.storage.getAlarm();
    if (current === null) {
      await this.ctx.storage.setAlarm(Date.now() + 1000);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async alarm() {
    try {
      await this.fetchAndBroadcast();
    } catch (e) {
      console.error("Hitilafu:", e.message);
    } finally {
      // Jiwekee alarm inayofuata, sekunde 1 baadaye
      await this.ctx.storage.setAlarm(Date.now() + 1000);
    }
  }

  async fetchAndBroadcast() {
    const resp = await fetch("https://api.mexc.com/api/v1/contract/kline/ETH_USDT?interval=Min5&limit=90");
    const raw = await resp.json();
    const data = Array.isArray(raw) ? raw[0] : raw;
    if (!data.data || !data.data.time) return;

    const d = data.data;
    const closes = d.close.map((c, i) => parseFloat(d.realClose ? d.realClose[i] : c));
    if (closes.length < 20) return;

    const recent = closes.slice(-20);
    const sma = recent.reduce((a, b) => a + b, 0) / 20;
    const variance = recent.reduce((a, b) => a + Math.pow(b - sma, 2), 0) / 20;
    const std = Math.sqrt(variance);
    const upper = sma + 2 * std;
    const lower = sma - 2 * std;
    const price = closes[closes.length - 1];

    let status = "bei iko ndani ya bands";
    if (price > upper) status = "bei imevuka UPPER";
    else if (price < lower) status = "bei imevuka LOWER";

    const json = JSON.stringify({
      status,
      price: +price.toFixed(2),
      upper: +upper.toFixed(2),
      middle: +sma.toFixed(2),
      lower: +lower.toFixed(2),
      timestamp: d.time[d.time.length - 1] * 1000,
    });

    if (json !== this.lastJsonString) {
      this.lastJsonString = json;
      this.ctx.getWebSockets().forEach(ws => {
        try { ws.send(json); } catch {}
      });
    }
  }

  async webSocketClose(ws) { ws.close(); }
  async webSocketError(ws) { ws.close(); }
}