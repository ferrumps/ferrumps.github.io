// M highlighted (mumps.eu's prototype, BACKLOG.md issue 222): mdBook's highlight.js has no grammar for M, and a grammar
// of regular expressions would read a command (`S`) and a variable named `s` alike. M's line has a shape instead: a
// label, the level's dots, then a command and its arguments in turn, one space after a command (two when it has no
// arguments) and one after its arguments, which hold no space outside a string. So each line is walked by that shape,
// its parts marked with highlight.js's own classes, which the site's colours already give. For ```m and ```mumps.
(function () {
    "use strict";

    const COMMAND = new RegExp(
        "^(b|break|c|close|d|do|e|else|f|for|g|goto|h|halt|hang|i|if|j|job|k|kill|l|lock|m|merge|n|new|o|open|q|quit|" +
            "r|read|s|set|tc|tcommit|tre|trestart|tro|trollback|ts|tstart|u|use|v|view|w|write|x|xecute|z[a-z]*)$",
        "i"
    );

    function escape(text) {
        return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function mark(kind, text) {
        return '<span class="hljs-' + kind + '">' + escape(text) + "</span>";
    }

    // where the field at `from` ends: the next space outside a string
    function fieldEnd(text, from) {
        let i = from;
        let quoted = false;
        while (i < text.length) {
            const c = text[i];
            if (c === '"') quoted = !quoted;
            else if (c === " " && !quoted) break;
            i += 1;
        }
        return i;
    }

    // a command's arguments (or a postcondition): strings, extrinsics, functions and special variables, globals,
    // entry references, numbers; names and operators as they are
    function args(text) {
        let out = "";
        let i = 0;
        while (i < text.length) {
            const rest = text.slice(i);
            let m;
            if (rest[0] === '"') {
                m = rest.match(/^"(?:[^"]|"")*"?/);
                out += mark("string", m[0]);
            } else if ((m = rest.match(/^\$\$[%A-Za-z0-9]*(?:\^[%A-Za-z][A-Za-z0-9]*)?/))) {
                out += mark("title", m[0]);
            } else if ((m = rest.match(/^\$[A-Za-z]+/))) {
                out += mark("built_in", m[0]);
            } else if ((m = rest.match(/^[%A-Za-z0-9]+\^[%A-Za-z][A-Za-z0-9]*/))) {
                out += mark("title", m[0]);
            } else if ((m = rest.match(/^\^[%A-Za-z][A-Za-z0-9]*/))) {
                out += mark("variable", m[0]);
            } else if ((m = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?/i))) {
                out += mark("number", m[0]);
            } else if ((m = rest.match(/^[%A-Za-z][A-Za-z0-9]*/))) {
                out += escape(m[0]);
            } else {
                m = [rest[0]];
                out += escape(rest[0]);
            }
            i += m[0].length;
        }
        return out;
    }

    function line(text) {
        let out = "";
        let i = 0;
        // a label and its formals
        let m = text.match(/^[%A-Za-z0-9][A-Za-z0-9]*(?:\([^)]*\))?/);
        if (m) {
            out += mark("title", m[0]);
            i = m[0].length;
        }
        // the line's start and its level's dots
        m = text.slice(i).match(/^[ \t]*(?:\.[ \t]*)*/);
        out += escape(m[0]);
        i += m[0].length;
        // a command and its arguments in turn
        while (i < text.length) {
            if (text[i] === ";") {
                out += mark("comment", text.slice(i));
                break;
            }
            const end = fieldEnd(text, i);
            const field = text.slice(i, end);
            const colon = field.indexOf(":");
            const name = colon < 0 ? field : field.slice(0, colon);
            if (COMMAND.test(name)) {
                out += mark("keyword", name);
                if (colon >= 0) out += ":" + args(field.slice(colon + 1));
            } else {
                out += args(field);
            }
            i = end;
            // one space, then the arguments (none when a second space follows)
            if (text[i] === " ") {
                out += " ";
                i += 1;
                const argsEnd = fieldEnd(text, i);
                out += args(text.slice(i, argsEnd));
                i = argsEnd;
            }
            m = text.slice(i).match(/^ +/);
            if (m) {
                out += m[0];
                i += m[0].length;
            }
        }
        return out;
    }

    document.querySelectorAll("code.language-m, code.language-mumps").forEach(function (block) {
        block.innerHTML = block.textContent.split("\n").map(line).join("\n");
        block.classList.add("hljs");
    });
})();
