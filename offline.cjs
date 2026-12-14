const fs = require("node:fs");
const read = (file) => fs.readFileSync(file, "utf8");
const html = read("play.html")
  .replace("BUNDLE", () => read("app.js").replaceAll("</script", "<\\/script"))
  .replace("SND64", () => fs.readFileSync("music.m4a").toString("base64"))
  .replace("LICENSE3", () => read("THREE-LICENSE.txt"));
fs.writeFileSync("dist/Play.html", html);
