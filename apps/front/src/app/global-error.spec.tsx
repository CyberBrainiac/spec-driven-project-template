import { renderToStaticMarkup } from "react-dom/server";
import GlobalError from "./global-error";

// Unit test of change 261203-1042 (environment `node`). The names come from
// openspec/changes/261203-1042-error-screens/specs/front-error-ui/spec.md.

describe("Root error file", () => {
  it("Error of the root layout", () => {
    const html = renderToStaticMarkup(
      <GlobalError
        error={new TypeError("data.map is not a function")}
        retry={vi.fn()}
      />,
    );

    expect(html).toContain('<html lang="en">');
    expect(html).toContain("<body");
    expect(html).toContain("Something went wrong.");
  });
});
