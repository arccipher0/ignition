const { chromium } = require("playwright"),
  fs = require("fs"),
  url = require("url"),
  path = require("path");
(async () => {
  let b = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    args: [
      "--disable-background-networking",
      "--disable-sync",
      "--disable-extensions",
      "--no-first-run",
      "--enable-gpu",
      "--use-angle=metal",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    let p = await b.newPage({ offline: true });
    p.on("pageerror", (e) => console.error(e));
    p.on("console", (m) => console.log(m.text().slice(0, 780)));
    await p.goto(
      url.pathToFileURL(path.resolve("test.html")).href +
        "?w=" +
        (process.env.W || (process.argv[2] === "film" ? 3840 : 1280)),
    );
    if (!(await p.evaluate(() => window.ready))) throw Error("app init");
    if (process.argv[2] === "film") return await require("./film.cjs")(p);
    let now = Date.now();
    for (let a of process.argv.slice(2)) {
      let data = await p.evaluate((t) => {
        if (t >= 32) capture(t, 4);
        else pose(t);
        return document
          .querySelector("canvas")
          .toDataURL("image/jpeg", 0.96)
          .split(",")[1];
      }, +a);
      fs.writeFileSync(a + ".jpg", Buffer.from(data, "base64"));
    }
    console.log("elapsed", Date.now() - now);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
