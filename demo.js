import fs from "node:fs";
const root = "porownanie";
const index = fs.readFileSync("dist/index.html", "utf8");
const read = (ext) =>
  fs.readFileSync(
    "dist/assets/" +
      fs.readdirSync("dist/assets").find((name) => name.endsWith(ext)),
    "utf8",
  );
const template = index
  .replace(/<script .*?<\/script>/, "")
  .replace(/<link .*?>/, "<style>" + read(".css") + "</style>");
let html = fs.readFileSync(root + "/index.html", "utf8");
for (const name of fs.readdirSync(root)) {
  const dir = root + "/" + name;
  if (!fs.existsSync(dir + "/board.json")) continue;
  const b = JSON.parse(fs.readFileSync(dir + "/board.json"));
  const demo = {
    b: { ...b, title: name, id: name, version: "1" },
    map: fs.readFileSync(dir + "/map.bin").toString("base64"),
  };
  fs.writeFileSync(
    dir + "/gra.html",
    template.replace(
      "</body>",
      () =>
        '<script type="module">window.demo=' +
        JSON.stringify(demo) +
        ";\n" +
        read(".js").replaceAll("</script", "<\\/script") +
        "</script></body>",
    ),
  );
  html = html.replace(
    "<h3>" + name + " ·",
    '<h3><a href="' + name + '/gra.html">Zagraj ↗</a>　' + name + " ·",
  );
}
fs.writeFileSync(root + "/index.html", html);
