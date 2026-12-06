
export default function appSrc(express, bodyParser, createReadStream, crypto, http) {
  const app = express();
  
const login = "6872f356-ba28-4c65-a28a-11e77ff132e0";


  app.enable("strict routing");

  app.use((req, res, next) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,OPTIONS,DELETE");
    res.set("Access-Control-Allow-Headers", "ngrok-skip-browser-warning,Content-Type,Accept");

    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }

    if (req.path !== "/" && !req.path.endsWith("/")) {
      const url = new URL(req.originalUrl, "http://localhost");
      return res.redirect(308, url.pathname + "/" + url.search);
    }

    next();
  });

  app.use(bodyParser.urlencoded({ extended: false }));
  app.use(bodyParser.json());

  app.get("/login/", (req, res) => {
    res.type("text/plain").send(login);
  });

  app.get("/code/", (req, res) => {
    res.type("text/plain");

    const stream = createReadStream(import.meta.url.substring(7));

    stream.on("error", () => {
      if (!res.headersSent) {
        res.status(500).send("Read error");
      } else {
        res.destroy();
      }
    });

    stream.pipe(res);
  });

  app.get("/sha1/:input/", (req, res) => {
    const hash = crypto
      .createHash("sha1")
      .update(req.params.input)
      .digest("hex");

    res.type("text/plain").send(hash);
  });

  const requestResource = (req, res) => {
    const addr = req.method === "POST"
      ? req.body?.addr ?? req.query.addr
      : req.query.addr;

    if (typeof addr !== "string" || !addr) {
      return res.status(400).type("text/plain").send("Missing addr");
    }

    let target;

    try {
      target = new URL(addr);
    } catch {
      return res.status(400).type("text/plain").send("Invalid URL");
    }

    if (target.protocol !== "http:") {
      return res.status(400).type("text/plain").send("Only HTTP is supported");
    }

    res.type("text/plain");

    const upstreamRequest = http.get(target, upstreamResponse => {
      res.status(upstreamResponse.statusCode || 200);
      upstreamResponse.pipe(res);
    });

    upstreamRequest.setTimeout(10000, () => {
      upstreamRequest.destroy();
    });

    upstreamRequest.on("error", () => {
      if (!res.headersSent) {
        res.status(502).send("Bad Gateway");
      } else {
        res.destroy();
      }
    });
  };

  app.get("/req/", requestResource);
  app.post("/req/", requestResource);

  app.all(/.*/, (req, res) => {
    res.type("text/plain").send(login);
  });

  return app;
}
