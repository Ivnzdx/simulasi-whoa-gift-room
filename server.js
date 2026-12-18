const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const TIKTOK_USER = process.env.TIKTOK_USER || ""; // isi username tanpa '@' kalau mau live gift

app.use(express.static(__dirname));

io.on("connection", (socket) => {
  console.log("Client terhubung:", socket.id);
  socket.on("test-gift", (payload) => {
    io.emit("tiktok-gift", payload);
  });
});

// Opsional: aktifkan kalau TIKTOK_USER diisi & paket tiktok-live-connector terpasang
if (TIKTOK_USER) {
  try {
    const { WebcastPushConnection } = require("tiktok-live-connector");
    const tiktok = new WebcastPushConnection(TIKTOK_USER);

    tiktok.connect().then((state) => {
      console.log(`Terhubung ke TikTok LIVE @${TIKTOK_USER} (roomId: ${state.roomId})`);
    }).catch((err) => {
      console.warn("Gagal konek TikTok LIVE:", err.message || err);
    });

    tiktok.on("gift", (data) => {
      if (data.giftType === 1 && !data.repeatEnd) return; // tunggu combo selesai
      const diamonds = Number(data.diamondCount || 0) * Number(data.repeatCount || 1);
      const tier = diamonds >= 100 ? "big" : diamonds >= 20 ? "mid" : "small";
      io.emit("tiktok-gift", {
        user: data.uniqueId ? `@${data.uniqueId}` : "@viewer",
        tier,
        diamonds
      });
    });
  } catch (err) {
    console.warn("tiktok-live-connector belum aktif:", err.message || err);
  }
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`WHOA Stage server aktif di http://localhost:${PORT}`);
});