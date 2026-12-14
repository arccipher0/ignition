const fs = require("fs");
module.exports = async (p) => {
  let h264 = fs.createWriteStream("frames.h264"),
    count = +(process.env.N || 1920),
    start = Date.now();
  await p.exposeFunction("saveNal", (buf) =>
    h264.write(Buffer.from(buf, "base64")),
  );
  try {
    await p.evaluate(
      async ({ count, samples }) => {
        const canvas = document.querySelector("canvas"),
          width = canvas.width,
          height = canvas.height;
        const cfg = {
          codec: width > 1920 ? "avc1.640034" : "avc1.64002a",
          width,
          height,
          bitrate: width > 1920 ? 102000000 : 28000000,
          framerate: 60,
          avc: { format: "annexb" },
          hardwareAcceleration: "prefer-hardware",
          latencyMode: "realtime",
        };
        console.log(
          "supported",
          (await VideoEncoder.isConfigSupported(cfg)).supported,
        );
        let err = null,
          nOut = 0,
          io = Promise.resolve();
        const encoder = new VideoEncoder({
          output(chunk) {
            let arr = new Uint8Array(chunk.byteLength);
            chunk.copyTo(arr);
            let str = "";
            for (let i = 0; i < arr.length; i += 16384)
              str += String.fromCharCode(...arr.subarray(i, i + 16384));
            let data = btoa(str);
            io = io.then(() => saveNal(data));
            nOut++;
          },
          error(e) {
            err = e;
          },
        });
        encoder.configure(cfg);
        let start = performance.now();
        for (let i = 0; i < count; i++) {
          capture(i, samples);
          let frame = new VideoFrame(canvas, {
            timestamp: Math.round((i * 1000000) / 60),
            duration: 16667,
          });
          encoder.encode(frame, {
            keyFrame:
              i % 120 === 0 ||
              [60, 225, 276, 330, 390, 780, 840, 1320].includes(i),
          });
          frame.close();
          if (err) throw err;
          if (encoder.encodeQueueSize > 4)
            await new Promise((r) =>
              encoder.addEventListener("dequeue", r, { once: true }),
            );
          if (i % 60 === 59) {
            await io;
            console.log(
              i + 1,
              "frames",
              Math.round(performance.now() - start) / 1000,
              "seconds",
            );
          }
        }
        await encoder.flush();
        await io;
        encoder.close();
        if (nOut !== count)
          throw Error("missing " + (count - nOut) + " frames");
      },
      { count, samples: +(process.env.S || 5) },
    );
  } finally {
    h264.end();
  }
  console.log("done", Date.now() - start);
};
