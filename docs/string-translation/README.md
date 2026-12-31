# String Translation Mechanism

This guide covers translation support for Gutenverse and JNews Blocks, from
source strings to the WordPress editor. Use it to audit an existing integration,
add missing translations, and test a production build with Loco Translate.

## 1. Prepare the workspace

- Locate the client repositories and their server checkouts. Read each repository's
  instructions and check the branch, working tree, diff, and submodule status.
  Preserve local changes and reuse existing hooks, loaders, and catalogs.
- Use the Node.js version and package manager specified by each project. Install
  dependencies, including Babel in the server repositories. Check PHP, WP-CLI
  with `wp i18n make-pot`, and Loco Translate on the test site.
- Check which files the clean task removes. Use an isolated build copy if it
  could remove local changes. Include the required assets and submodules.
- Limit changes to the requested products. Keep license endpoints, requests,
  validation, permissions, tiers, token substitution, and execution order intact.
  Limit server changes to client-facing JavaScript strings. Leave PHP handlers,
  API logic, database records, payments, and transaction data untouched.

## 2. Choose the text domain

| Repository | Text domain | String ownership |
| --- | --- | --- |
| `gutenverse` | `gutenverse` | Main plugin and its bundled Core |
| `gutenverse-form` | `gutenverse-form` | Built-in Form features |
| `gutenverse-extend` | `gutenverse-pro` | Pro client and features delivered by `gutenverse-server`, including Pro Form controls |
| `gutenverse-optimizer` | `gutenverse-optimizer` | Built-in Optimizer features when in scope |
| `jnews-blocks` | `jnews-blocks` | Base plugin |
| `jnews-blocks-pro` | `jnews-blocks-pro` | Pro plugin and shared features delivered by `jnews-license` |
| `jnews-block-theme` | `jnews-block-theme` | Theme, wizard, and theme-only banners |

Shared Core source uses `'--gctd--'`. Replace it with the owning product's
domain in packaged PHP, JavaScript, and `block.json` files before extraction.
Check the final package for unresolved placeholders.

When several plugins bundle Core, check which copy WordPress loads. A submenu
label and a page heading can come from different domains. For example, translate
`Form Settings` in both `gutenverse-form` and the product that provides the
active Core when the heading comes from Core's `getSettingTitle()`.

## 3. Mark user-facing strings

Audit JSX, dashboard panels, custom controls, dropdown labels, tooltips,
placeholders, descriptions, notices, dialogs, accessibility text, and block
metadata. Use `@wordpress/i18n` in JavaScript and WordPress gettext functions
in client PHP. Use single quotes for domain arguments and standard JSON syntax
in metadata files.

- Use literal source strings with `__()`, `_x()`, `_n()`, or `_nx()`.
  Preserve context, plurals, whitespace, markup, URLs, and placeholders.
- Use `sprintf` for dynamic values, numbered placeholders for multiple values,
  and translator comments to describe their meaning.
- Keep identifiers, hook names, slugs, option values, CSS classes, technical
  attributes, and product names stable.

### License labels and values

Translate interface labels such as `Status`, `Validity`, `License Type: %s`,
and activation buttons. Preserve the server's status, plan, dates, validity,
remaining days, and lifetime indicator, including existing display casing.
Avoid status maps, date conversion, new tokens such as `--licenseislifetime--`,
and gettext calls around raw values.

```jsx
const licenseStatus = '--licensestatus--';
<span className={`pin-label ${licenseStatus}`}>{licenseStatus.toUpperCase()}</span>
```

Review `gutenverse-server/src/pro/filters/part/data/license-panel.js` and these
files in `jnews-license` when auditing license text.

- `src/jnews-block/filters/part/dashboard/license-page.js`
- `src/license/filters/part/license-panel.js`
- `src/license/filters/part/data/license-panel.js`

## 4. Generate the translation template

```mermaid
flowchart TD
    A["Client and Core source"] --> B["Build assets and replace Core domain"]
    B --> C["Product PHP, JS and block.json"]
    D["Server checkout from .env"] --> E["Read client-facing JS source"]
    E --> F["Extract gettext calls by domain with Babel"]
    F --> G["Temporary POT with client loader references"]
    C --> H["WP-CLI make-pot"]
    G -->|"Merge for Pro and theme"| H
    H --> I["Product POT in languages"]
    I --> J["Loco Translate sync and save PO"]
    J --> K["MO or l10n.php for PHP and block metadata"]
    J --> L["JSON for each registered script path"]
    E --> M["Build server bundles separately"]
    M --> N["Verify bundle calls against extracted strings"]
```

Base plugins generate their POT from the client package. Pro plugins and the
theme also extract strings from local server source. Server bundles are needed
for bundle verification. The POT generator reads the source directly.

### Configure local server paths

Clone `gutenverse-server` and `jnews-license` locally as needed. Install their
dependencies. Add the relevant entry to the client repository's root `.env`.
Use an absolute path or a path relative to the client root. Preserve other
settings, keep `.env` out of Git, and document the example in `.env.example`.
An exported environment variable takes precedence.

```dotenv
# gutenverse-extend
GUTENVERSE_SERVER_REPO=../gutenverse-server

# jnews-blocks-pro and jnews-block-theme
JNEWS_LICENSE_REPO=../jnews-license
```

The client runs `scripts/generate-pot.cjs` with the package directory, domain,
environment variable, and loader path. These examples run from the respective
client roots after building the assets.

```sh
# gutenverse-extend
node scripts/generate-pot.cjs ./release/gutenverse-pro gutenverse-pro GUTENVERSE_SERVER_REPO assets/js/gpro.js

# jnews-blocks-pro
node scripts/generate-pot.cjs ./release/jnews-blocks-pro jnews-blocks-pro JNEWS_LICENSE_REPO assets/js/jnewsblockspro.js

# jnews-block-theme
node scripts/generate-pot.cjs ./jnews-block-theme jnews-block-theme JNEWS_LICENSE_REPO assets/js/jnewsblockpro.js
```

The theme generates its POT before copying the theme to `release/`. The Pro
plugins generate theirs in the prepared release directories.

### Extract and merge server strings

The server's `scripts/export-i18n-catalog.cjs` reads
`scripts/i18n-catalog.config.json`. Fail the build if required sources or
dependencies are missing. Parse relevant gettext calls with Babel, preserving
context, plurals, and translator comments. Write temporary extraction input
under the client loader's relative path. Run `wp i18n make-pot` on that input,
then use `--merge` when generating the product POT. Clean up temporary files
in a `finally` block. Keep premium source, `server-i18n` scripts, and separate
`assets/i18n` catalogs out of the client package.

**Gutenverse Server** follows local imports from the entry points in
`src/pro/`. Verify the output in `gutenverse-pro/assets/js/`.

| Entry point | Bundle |
| --- | --- |
| `index.js` | `valid.js` |
| `nolicense.js` | `nolicense.js` |
| `invalidlicense.js` | `invalidlicense.js` |
| `media-runtime.js` | `media-runtime.js` |
| `optimizer-media-webp-ui.js` | `optimizer-media-webp-ui.js` |

Exclude server-only blocks, Account, internal dashboard, WooCommerce, and PHP
API code. The Pro control in `src/pro/filters/part/form-input-option.js` uses
`'gutenverse-pro'` even when it appears in a Form block.

**JNews License** scans `src/jnews-block` and the configured shared modules
`src/jnews-core/components/index.js`, `src/jnews-core/controls/index.js`, and
`src/license/literal.js`. Apply the shared domain conversion only to the JNews
Blocks bundles through `.config/scripts/jnews-block-i18n.cjs`. Check actual
consumers before assigning the theme domain. The license dashboard is shared.
Verify `valid-jnews-block.js`, `nolicense-jnews-block.js`, and
`invalidlicense-jnews-block.js`.

## 5. Load JavaScript translations in WordPress

```mermaid
flowchart TD
    A["Register script and domain"] --> B["wp_set_script_translations"]
    B --> C["Load JSON for locale and script path"]
    C --> D{"Script type"}
    D -->|"Local"| E["Controls, dashboard or wizard"]
    D -->|"Gutenverse Pro"| F["gpro.js"]
    D -->|"JNews Pro without theme"| G["jnewsblockspro.js"]
    D -->|"JNews theme active"| H{"Pro handle registered?"}
    H -->|"Yes"| I["Insert Pro translations before theme loader"]
    H -->|"No"| J["jnewsblockpro.js with theme domain"]
    I --> J
    F --> K["Run existing license request"]
    G --> K
    J --> K
    K --> L["Server selects bundle for license state"]
    L --> M["Resolve gettext by domain and context"]
    E --> M
    M --> N["Display translation or source text"]
    L --> O["Display original license values"]
```

Check `Text Domain`, `Domain Path`, the `languages/` directory, and the actual
registered handle. Call `wp_set_script_translations()` after registration and
ensure `wp-i18n` loads first. Cover the editor, dashboard, wizard, notifications,
custom controls, and media runtime where applicable.

| Product | Handle | Loader |
| --- | --- | --- |
| Gutenverse Pro | `gutenverse-pro` | `assets/js/gpro.js` |
| JNews Blocks Pro | `jnews-blocks-pro` | `assets/js/jnewsblockspro.js` |
| JNews Block Theme | `jnews-block-pro` | `assets/js/jnewsblockpro.js` |

Check `gutenverse-pro/includes/class-editor-assets.php` in `gutenverse-extend`
and `includes/class/class-dashboard.php` in the JNews Blocks Pro package.
When the theme is active, check `inc/class/class-asset-enqueue.php` in the
theme. If the Pro handle is registered, obtain its translations with
`wp_scripts()->print_translations( 'jnews-blocks-pro', false )` and insert
the result once with `wp_add_inline_script()` in the `before` position for
the theme loader. Run a single JNews license loader. Verify the wizard also
works with Pro inactive.

Check trailing slashes in paths and URLs. A double slash can change the JSON
path hash. Let WordPress resolve the locale and file name.

## 6. Preserve translated block metadata

```mermaid
flowchart TD
    A["Register block.json in PHP"] --> B["WordPress translates metadata with block context"]
    B --> C["WP_Block_Type_Registry"]
    C --> D["Expose serverBlockMetadata to editor and dashboard"]
    D --> E{"Matching block name and field?"}
    F["JavaScript metadata and settings"] --> E
    E -->|"Yes"| G["Omit the original field from copied JS metadata"]
    E -->|"No"| H["Keep local or custom metadata"]
    G --> I["Register with PHP definition and JS settings"]
    H --> I
    G --> J["Merge registry values and JS overrides in updateBlockList"]
    H --> J
    J --> K["Internal list including disabled blocks"]
```

Use `gutenverse/gutenverse-core` as the reference checkout. Review each
submodule independently. Keep its version and unrelated changes intact.

1. Set `textdomain` in `block.json`. WordPress translates the title, description,
   and keywords using the contexts `block title`, `block description`, and
   `block keyword`. Calling `__(metadata.title)` loses that context.
2. Read registered fields through `Blocks::get_server_block_metadata()`.
   Core exposes them as `serverBlockMetadata` in `GutenverseConfig` and
   `GutenverseDashboard`.
3. In `src/editor-helper/index.js`, `getBlockRegistrationSettings()` copies
   the JS metadata and removes only fields supplied by the registry for the
   matching block name. WordPress merges the PHP definition with the JS
   settings. Preserve explicit overrides, attributes, supports, edit,
   save, deprecated definitions, tiers, and custom fields.
4. Use the helper in Core's `src/blocks/index.js`, Gutenverse's
   `src/editor/index.js`, and the relevant companion plugin entry points.
   Keep the active-block check, categories, feature rules, and ordering.
5. Keep `updateBlockList()` independent of editor registration so disabled
   blocks still appear in the dashboard. Test JS-only blocks, dynamic Social
   Share names, and older configurations with no registry data.

Remove obsolete translation-only `block_type_metadata_settings` hooks or
`blocks.registerBlockType` filters when migrating older implementations.

## 7. Build and verify

Check PHP, JavaScript, and JSON syntax. Run `git diff --check` in each changed
repository and submodule. Inspect each project's `package.json` for the build
sequence. Use `pnpm run production` for the clients and Gutenverse Server,
and `npm run production` for JNews License.

| Location | Verification |
| --- | --- |
| `gutenverse-server` | `pnpm i18n:verify` |
| `jnews-license` | `npm run i18n:verify` |
| Clients that define the script | `pnpm i18n:check` |

Compare static gettext calls against the current sources and packaged POT.
Check the ZIP, domain, headers, contexts, placeholders, loader references,
and nonempty catalogs. Look for stale files and accidental `.env` inclusion.
Use current source coverage as the baseline. Check `Default Value Type` in
Gutenverse Pro, `Ads Random Position` in JNews Blocks Pro, and
`Import All Pages` in the theme.

For manual testing, copy requested ZIPs to a dated folder in Downloads.
Label server and client packages clearly. Install only client packages on
the WordPress test site.

## 8. Test production builds with Loco Translate

Use a dedicated WordPress test site for production package tests.
Confirm the URL and database, record active plugins,
theme, versions, and locale, and back up existing packages and translations.
Use a separate test catalog or a recoverable copy of the user's PO.

1. Install the new client ZIP. Select the matching plugin or theme in Loco
   Translate, sync with the latest POT, translate sample strings in `id_ID`,
   and save. A POT is a source template. Provide a PO for translation imports.
2. Run `msgfmt --check --check-format` on the test PO. Check the MO or
   `l10n.php` file and the JavaScript JSON files. Compare the JSON hash with
   the MD5 of the relative loader path. Verify translations load before the
   corresponding script.
3. Inspect the actual interface using the checks below. Test source-text
   fallback with an untranslated entry.

| Area | Checks |
| --- | --- |
| Editor and Blocks dashboard | Container title, description, keywords, and Container Layout. Sample translations include `Pembungkus`, `Tambah container flex`, and `Tata Letak Kontainer`. |
| Form | Form Builder and Text Input metadata, icon alignment options, dashboard panels, and the active Core's settings heading. |
| Gutenverse Pro | Video Source and Playlist Limit. |
| JNews Blocks Pro | Ads Random Position and Paywall Status. |
| Theme | Import All Pages in the wizard and one active JNews license loader. |
| License panels | Translated labels with unchanged server values. |

Avoid saving editor content, changing licenses, making purchases, or importing
demo data. Restore temporary locale, plugin settings, and test data. If the
test server runs older bundles, record the version difference and the checks
it prevents. Keep production servers and development sites out of the test.

## 9. Report results

List changed repositories and files, build results, ZIP locations, visual
checks, and any limitations. Distinguish observed UI results from POT, JSON,
and bundle inspection. Describe failures and recovery steps. Confirm the
scope of license-related changes and whether PHP handlers were touched.
Successful extraction alone cannot establish runtime coverage.
