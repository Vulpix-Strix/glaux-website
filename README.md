# Glaux Website

_The home of a console that never existed._

[Glaux G1](https://github.com/Vulpix-Strix/glaux) is an open-source fantasy console developed by Vulpix Strix. Inspired by the hardware of the early 1990s, it brings programming, pixel art and sound together in a single environment for making games.

This repository contains the source code of [glauxconsole.dev](https://glauxconsole.dev), the official Glaux website.

- [Documentation and API reference](https://glauxconsole.dev/en/docs)
- [Glaux source code](https://github.com/Vulpix-Strix/glaux)
- [Credits](https://glauxconsole.dev/en/credits)

## Running the site

You need Git, Node.js 22.19 or later, and [pnpm](https://pnpm.io/installation). The pnpm version the project uses is set in `package.json`.

```sh
git clone https://github.com/Vulpix-Strix/glaux-website.git
cd glaux-website
pnpm install
pnpm dev
```

Then open <http://localhost:3000>.

The documentation is not stored here. The first run downloads it, along with the console's credits, from the Glaux repository on GitHub. No account or token is needed. Later runs reuse that copy, and `pnpm glaux:sync` updates it.

## Contributing

Bug reports, suggestions and pull requests are welcome.

- Problems with the website go in [this repository's issues](https://github.com/Vulpix-Strix/glaux-website/issues).
- Problems with the console, its scripting API or its documentation go in [Glaux's issues](https://github.com/Vulpix-Strix/glaux/issues). The documentation is written there, so fixes to it belong there too.

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to check your changes and how the site is put together.

## License

The website's source code is available under the [MIT License](LICENSE).

The license does not cover everything you see on the site:

- The documentation is imported from [Glaux](https://github.com/Vulpix-Strix/glaux) and is not relicensed here.
- The license does not extend to the Glaux and Vulpix Strix names and branding, or to artwork credited separately.
- Fonts and third-party art are listed with their terms in [ASSET-CREDITS.txt](public/ASSET-CREDITS.txt).
- The Rhai grammar used for syntax highlighting is under the [Mozilla Public License 2.0](src/lib/glaux/grammars/README.md).
