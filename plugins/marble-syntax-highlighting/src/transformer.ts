import fs from "fs";
import path from "path";
import rehypePrettyCode from "rehype-pretty-code";
import { getSingletonHighlighter } from "shiki";
import type { Options as CodeOptions, Theme as CodeTheme } from "rehype-pretty-code";
import type { QuartzTransformerPlugin, JSResource, CSSResource } from "@quartz-community/types";
import { tokenClassifierTransformer } from "./token-classifier";
// @ts-expect-error - inline script import handled by Quartz bundler
import clipboardScript from "./scripts/clipboard.inline";
import clipboardStyle from "./styles/clipboard.scss";

interface Theme extends Record<string, CodeTheme> {
  light: CodeTheme;
  dark: CodeTheme;
}

/** A TextMate grammar file (JSON) to register with Shiki as an extra language. */
export interface GrammarOption {
  /** Path to the grammar JSON, relative to the site's root folder. */
  file: string;
  /** Language name used in code fences. */
  name: string;
  /** Other code fence names for the same language. */
  aliases?: string[];
}

export interface SyntaxHighlightingOptions {
  theme?: Theme;
  keepBackground?: boolean;
  clipboard?: boolean;
  tokenClassification?: boolean;
  grammars?: GrammarOption[];
}

// Loads the extra grammars (for this site, the Marble/PLVC grammar shared with the
// VS Code extension in ifs-marble-lang-server) so their code fences get real
// highlighting instead of falling back to plain text.
function loadGrammars(grammars: GrammarOption[]) {
  return grammars.map(({ file, name, aliases = [] }) => {
    const raw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), "utf-8"));
    return { ...raw, name, aliases };
  });
}

const defaultOptions: SyntaxHighlightingOptions = {
  theme: {
    light: "github-light",
    dark: "github-dark",
  },
  keepBackground: false,
  clipboard: true,
  tokenClassification: true,
};

export const SyntaxHighlighting: QuartzTransformerPlugin<Partial<SyntaxHighlightingOptions>> = (
  userOpts,
) => {
  const opts = { ...defaultOptions, ...userOpts };
  const { clipboard, tokenClassification, grammars = [], ...codeOpts } = opts;

  const rehypeOpts: CodeOptions = { ...(codeOpts as CodeOptions) };

  if (grammars.length > 0) {
    const extraLangs = loadGrammars(grammars);
    rehypeOpts.getHighlighter = (options) =>
      getSingletonHighlighter({
        ...options,
        langs: [...(options.langs ?? []), ...extraLangs],
      });
  }

  if (tokenClassification) {
    rehypeOpts.transformers = [...(rehypeOpts.transformers ?? []), tokenClassifierTransformer()];
  }

  return {
    name: "SyntaxHighlighting",
    htmlPlugins() {
      return [[rehypePrettyCode, rehypeOpts]];
    },
    externalResources() {
      const js: JSResource[] = [];
      const css: CSSResource[] = [];

      if (clipboard) {
        js.push({
          script: clipboardScript,
          loadTime: "afterDOMReady",
          contentType: "inline",
        });

        css.push({
          // In Quartz's base layer, so themes (e.g. @quartz-themes/core's `obsidian` layer)
          // can restyle the button.
          content: `@layer quartz-base {\n${clipboardStyle}\n}`,
          inline: true,
        });
      }

      return { js, css };
    },
  };
};
