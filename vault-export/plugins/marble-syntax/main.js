'use strict';

var obsidian = require('obsidian');

// ─── Self-contained Marble / PLVC tokenizer ──────────────────────────────────
// No dependency on window.Prism or any other external library.
// Each rule is [className, RegExp anchored to ^ (start of remaining input)].
// Rules are tried in order; the first match wins. Word-class rules only fire
// at a word boundary so they never match mid-identifier.

const RULES = [
    // Comments (consume before anything else)
    ['comment',         /^\/\*[\s\S]*?\*\//],
    ['comment',         /^\/\/.*/],
    // Strings
    ['string',          /^"(?:[^"\\]|\\.)*"/],
    // @Override / @DynamicComponentDependency
    ['annotation',      /^@Override\b/],
    ['annotation',      /^@DynamicComponentDependency[ \t]+[A-Z][A-Z0-9]*/],
    // Types — must appear before entity-name (both start with capital letters)
    ['marble-type',     /^(?:Text|Number|Boolean|Date|Timestamp|Binary|Enumeration|LongText|Stream|Lookup|Structure|TEXT|NUMBER|DATE|TIME|TIMESTAMP|BOOLEAN|BLOB|CLOB|UUID)(?![A-Za-z0-9_])/],
    // Constants — layer names, CRUD, category, mode, size tokens
    ['marble-constant', /^(?:Core|Cust|Cus[2-9]|Test|Users|Hidden|System|Integration|ExternalB2B|NativeMobile|Create|Read|Update|Delete|StateChange|Small|Medium|Large|FullWidth|SingleCellEdit|MultiRowEdit|SelectedRecords|Global|Nested|OnFinish|OnLeaveFocus|SingleRowEdit|SingleRecord|Standalone|OnLostFocus|Buffer|Unbound)(?![A-Za-z0-9_])/],
    // File-type declaration keywords: first word in every Marble file
    ['kw-declaration',  /^(?:projection|client|fragment)(?![A-Za-z0-9_])/],
    // Construct keywords: things that define a named block
    ['kw-construct',    /^(?:entityset|entity|query|virtual|structure|action|function|enumeration|value|navigator|entry|page|list|group|dialog|assistant|command|lov|field|step|singleton|selector|searchcontext|commandgroup|fieldset|groupingfieldset|groupingfield|repeatingsection|card|sheet|badge|boolean|computedfield|staticfield|static|measure|currency|markdowntext|htmltext|stateindicator|progressfield|radiogroup|ratingcontrol|itempicker|colorpicker|addressfield|daterangefield|datetimepicker|signature|fileselector|contactwidget|imageviewer|jsonviewer|xdviewer|detailsview|objectconnection|processviewer|plugin|barchart|linechart|piechart|funnelchart|radarchart|stackedchart|calendar|stackedcalendar|yearview|timeline|tree|treediagram|ganttchart|boxmatrix|kanbanboard|kanbancard|map|arrange|resizablearrange|tabs|tab|panel|singlestep|steps|smarteditor|digitalsignature)(?![A-Za-z0-9_])/],
    // Modifier / sub-keywords: directives inside a block
    ['kw-modifier',     /^(?:crud|from|keys|ludependencies|attribute|reference|array|defaultwhere|initialcheck|supportwarnings|parameter|include|category|label|editable|fetch|format|required|maxlength|multiline|where|size|using|orderby|editmode|startupmode|savemode|bind|enabled|mode|input|output|execute|bulkexecute|navigate|bulknavigate|parent|at|index|finish|cancel|dataRow|component|layer|description|states|startstate|state|endstate|transitionTo|on|always|to|context|offlinefilter|currentdatafilter|nestedwithcrud|implementation|basedon|alterattribute|syncpolicy|enumerationtype|exec|subset|identifier|computeditem|aggregate|lu|insertable|updatable|lovcolumn|default|validate|message|alias|implementationtype|displaytimezone|additionaltimezones|inlined|fileinfo|filename|mimetype|call|set|if|else|exit|when|variable|global|condition|messagebox|confirm|alert|toast|info|warning|success|error|refresh|copy|focus|printdialog|super|bulkcall|back|init|final|cancelled|next|restart|setup|initcontext|urlparameter|urlparametername|wfaction|warningsenabled|translatable|lobby|external|home|toplevel|for|with|into|clone|this|original|selection|isNew|activestage|advancedview|allday|alldaylabel|autorestart|availableitemslabel|basedate|boxcolor|boximage|boxtitle|boxvalue|centerlabel|collapsed|columnexclude|columnvisible|compactmode|completed|connections|copyoncruddefault|count|crosshairs|customdaterange|date|defaultemphasis|defaultfilter|defaults|defaultsearchfields|defaulttoprevious|details|display|displayvalue|dynamic|emphasis|enableordering|end|enddate|enumerationtrue|exclude|falselabel|fetchsize|fieldhint|fieldorder|anchor|followedby|fieldranking|filter|filterexclude|filterlabel|freeinput|fullscreen|groupby|grouping|header|height|hidekey|icon|iconset|initialfocus|initialview|keeponrestart|legends|lovswitch|maxrating|multiselect|navicontexts|node|rootnode|oncopy|onmove|optional|orientation|pinnedsearchfields|preselect|preserveprecision|preview|ranking|regexp|requiredsearchfields|resource|searchable|selecteditemslabel|showasaction|showlabel|showonlydate|skipattribute|slotsize|sortable|source|start|startdate|staticlabel|style|summary|summaryfield|text|tile|timemarker|total|truelabel|type|uniteditable|unitexportlabel|unitlookup|unitrequired|unitselector|unitvisible|url|valid|validatecommand|valuelabel|view|visible|visibility|weeknumbers|weekstart|workdayend|workdaystart|zoomlevels|crudactions|new|edit|delete|create|paste|idletimer|selectionchanged|swipeactions|swipeaction|rightswipe|leftswipe|cardclick|drag|hashcontent|duration|colorpalette|colorvalue|columns|chartsettings|argument|argumentselector|valueselector|split|colorsplit|constantline|pattern|topn|markers|seriestype|x|y|xaxis|yaxis|expression|image|object|uri|latitude|longitude|polyline|startlocation|endlocation|pinstyle|clustercommand|shape|move|resize|snaptime|timerange|currenttime|starttime|endtime|datagrid|ganttchartitem|ganttchartitemstyle|ganttchartrow|ganttchartschedule|ganttcharttimemarker|ganttcolumn|ganttfield|ganttdependency|dependencytype|fromitem|toitem|scheduleid|schedulestart|scheduleend|kanbancolumn|daysinfo|reports|attendance|progressarea|cardindication|indication|statuses|status|controlling|wageleft|jobleft|weeklength|minuteincremenets|serverusesminutes|editduration|createreport|createattendance|showwageattendance|showdailystatus|showinfoattendance|showweeklyprogress|showweeknumber|onfileselect|onfiledelete|remoteassistance|aisettings|disclaimer|indicateai|copilotprompt|prompttext|smartinputs|smart)(?![A-Za-z0-9_])/],
    // PascalCase identifiers: entity names, projection names, fragment names
    ['entity-name',     /^[A-Z][A-Za-z0-9_]*/],
    // Plain lowercase identifiers (consumed but not colored, for efficiency)
    ['plain',           /^[a-z_][A-Za-z0-9_]*/],
    // Numbers
    ['number',          /^\d+(?:\.\d+)?(?![A-Za-z_])/],
    // Association operators
    ['operator',        /^\/(?:CASCADE|NOCHECK|CUSTOMLIST|CUSTOM(?!LIST))/],
    // Punctuation
    ['punctuation',     /^[{}[\]();,]/],
];

// These rule classes only fire at a word boundary
const WORD_RULES = new Set([
    'marble-type', 'marble-constant',
    'kw-declaration', 'kw-construct', 'kw-modifier',
    'entity-name', 'plain', 'number',
]);

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const esc = s => s.replace(/[&<>]/g, c => ESC[c]);

function tokenize(source) {
    let html = '';
    let pos = 0;
    const len = source.length;
    let lineHasContent = false; // tracks whether non-whitespace has appeared on the current line

    while (pos < len) {
        const ch   = source[pos];
        const prev = pos > 0 ? source[pos - 1] : '\0';
        const rem  = source.slice(pos);

        // Newline resets the line-content tracker
        if (ch === '\n') {
            lineHasContent = false;
            html += '\n';
            pos++;
            continue;
        }

        const atBound = pos === 0 || !/[A-Za-z0-9_]/.test(prev);

        // Section dividers: --------- LABEL --------- (10+ dashes at start of line, before any non-whitespace)
        if (!lineHasContent && ch === '-' && /^-{10,}/.test(rem)) {
            const m = rem.match(/^[^\n]*/)[0];
            html += `<span class="token comment">${esc(m)}</span>`;
            pos += m.length;
            continue;
        }

        // -- line comments (SQL-style; not preceded by dash or alphanumeric/underscore)
        if (ch === '-' && source[pos + 1] === '-' && prev !== '-' && !/[A-Za-z0-9_]/.test(prev)) {
            const m = rem.match(/^[^\n]*/)[0];
            html += `<span class="token comment">${esc(m)}</span>`;
            pos += m.length;
            lineHasContent = true;
            continue;
        }

        // = operator — but not ==, <=, >=, !=
        if (ch === '=' && source[pos + 1] !== '=' && !'<>!='.includes(prev)) {
            html += '<span class="token operator">=</span>';
            lineHasContent = true;
            pos++;
            continue;
        }

        let matched = false;
        for (const [cls, re] of RULES) {
            if (WORD_RULES.has(cls) && !atBound) continue;

            const m = rem.match(re);
            if (m) {
                if (cls === 'plain') {
                    html += esc(m[0]); // no span — plain identifiers stay default color
                } else {
                    html += `<span class="token ${cls}">${esc(m[0])}</span>`;
                }
                pos += m[0].length;
                matched = true;
                lineHasContent = true;
                break;
            }
        }

        if (!matched) {
            html += esc(ch);
            pos++;
            if (ch !== ' ' && ch !== '\t' && ch !== '\r') lineHasContent = true;
        }
    }

    return html;
}

// ─── Obsidian Plugin ─────────────────────────────────────────────────────────

class MarbleSyntaxPlugin extends obsidian.Plugin {
    async onload() {
        const renderBlock = (source, el) => {
            const pre  = el.createEl('pre',  { cls: 'marble-block' });
            const code = pre.createEl('code', { cls: 'marble-code' });
            code.innerHTML = tokenize(source);
        };

        this.registerMarkdownCodeBlockProcessor('plvc',        renderBlock);
        this.registerMarkdownCodeBlockProcessor('marble',      renderBlock);
        this.registerMarkdownCodeBlockProcessor('ifs-marble',  renderBlock);
    }
}

module.exports = MarbleSyntaxPlugin;
