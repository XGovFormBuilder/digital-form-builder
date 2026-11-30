import * as Code from "@hapi/code";
import * as Lab from "@hapi/lab";
import fs from "fs";
import path from "path";
import vm from "vm";

const { expect } = Code;
const lab = Lab.script();
exports.lab = lab;
const { suite, test } = lab;

const script = fs.readFileSync(
  path.join(__dirname, "../../../public/static/modal-dialog.js"),
  "utf8"
);

type Options = {
  redirectUrl?: string;
  prePopQueryString?: string;
  prePopParamsLoaded?: boolean;
};

// jQuery chain stub: any method returns the chain, .data() returns undefined
const chain: object = new Proxy(function () {}, {
  get: (_target, prop) => (prop === "data" ? () => undefined : chain),
  apply: () => chain,
});

// Loads modal-dialog.js against stubs and returns the URL redirect() navigates to
function redirectTarget({
  redirectUrl = "timeout",
  prePopQueryString = "",
  prePopParamsLoaded = true,
}: Options) {
  const replaced: string[] = [];
  const win: Record<string, unknown> = {
    location: { replace: (url: string) => replaced.push(url) },
    jQuery: chain,
  };

  if (prePopParamsLoaded) {
    win.PrePopParams = { queryString: () => prePopQueryString };
  }

  vm.runInNewContext(script, {
    window: win,
    document: { getElementById: () => null },
  });

  const { modalDialog } = win.GOVUKFrontend as {
    modalDialog: { timeOutRedirectUrl: string; redirect: () => void };
  };
  modalDialog.timeOutRedirectUrl = redirectUrl;
  modalDialog.redirect();

  return replaced;
}

suite("modal-dialog.js redirect()", () => {
  test("redirects to the timeout url unchanged when prepop-params.js is not loaded", () => {
    expect(redirectTarget({ prePopParamsLoaded: false })).to.equal(["timeout"]);
  });

  test("redirects to the timeout url unchanged when no values are stored", () => {
    expect(redirectTarget({ prePopQueryString: "" })).to.equal(["timeout"]);
  });

  test("appends the stored r and d to the timeout url", () => {
    expect(redirectTarget({ prePopQueryString: "r=abc000&d=01F2" })).to.equal([
      "timeout?r=abc000&d=01F2",
    ]);
  });

  test("joins with & when the timeout url already has a query string", () => {
    expect(
      redirectTarget({
        redirectUrl: "timeout?lang=cy",
        prePopQueryString: "r=abc000",
      })
    ).to.equal(["timeout?lang=cy&r=abc000"]);
  });
});
