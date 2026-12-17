const express = require("express");

const app = express();
app.use(express.json());

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;
const PORT = process.env.PORT || 3000;

const PUBLIC_URL =
  "https://telegram-agent-bridge-production.up.railway.app";

app.get("/", (req, res) => {
  res.send("Telegram bridge is running");
});

app.post("/telegram/webhook", async (req, res) => {
  const receivedSecret =
    req.headers["x-telegram-bot-api-secret-token"];

  if (!SECRET || receivedSecret !== SECRET) {
    return res.sendStatus(403);
  }

  res.sendStatus(200);

  try {
    const message = req.body.message;
    if (!message?.text) return;

    await sendMessage(
      message.chat.id,
      `连接成功，我收到了：${message.text}`
    );
  } catch (error) {
    console.error("处理消息失败：", error);
  }
});

async function sendMessage(chatId, text) {
  const response = await fetch(
    `https://api.telegram.org/bot${TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }
}

async function registerWebhook() {
  const response = await fetch(
    `https://api.telegram.org/bot${TOKEN}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: `${PUBLIC_URL}/telegram/webhook`,
        secret_token: SECRET
      })
    }
  );

  console.log("Webhook registration:", await response.text());
}

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);

  try {
    await registerWebhook();
  } catch (error) {
    console.error("Webhook 注册失败：", error);
  }
});
