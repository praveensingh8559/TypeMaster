/* ==========================================================================
   TypeMaster — 50-Day Curriculum, Stages, Practice Pools & Final Exam Data
   ========================================================================== */

(function (global) {
  "use strict";

  const STAGES = [
    {
      id: 1,
      title: "Muscle Memory",
      subtitle: "Days 1–10 • Home Row, Finger Placement & Core Keys",
      daysRange: "1–10",
      starThresholds: { twoStarWpm: 18, threeStarWpm: 28 }
    },
    {
      id: 2,
      title: "Short Words",
      subtitle: "Days 11–20 • 3–4 Letter Words & Core Dev Terms",
      daysRange: "11–20",
      starThresholds: { twoStarWpm: 24, threeStarWpm: 36 }
    },
    {
      id: 3,
      title: "Medium Flow & Shift",
      subtitle: "Days 21–30 • 5–6 Letter Words, Capitalization & Shift",
      daysRange: "21–30",
      starThresholds: { twoStarWpm: 30, threeStarWpm: 44 }
    },
    {
      id: 4,
      title: "Syntax & Symbols",
      subtitle: "Days 31–40 • Long Identifiers, Numbers & Code Operators",
      daysRange: "31–40",
      starThresholds: { twoStarWpm: 28, threeStarWpm: 42 }
    },
    {
      id: 5,
      title: "Master Coder",
      subtitle: "Days 41–50 • Python, Java, DSA & Technical Prose",
      daysRange: "41–50",
      starThresholds: { twoStarWpm: 26, threeStarWpm: 40 }
    }
  ];

  // Helper to build randomized sequences from a word/token pool
  function buildFromPool(pool, count) {
    const out = [];
    let last = "";
    for (let i = 0; i < count; i++) {
      let pick = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1 && pick === last) {
        pick = pool[(pool.indexOf(pick) + 1) % pool.length];
      }
      out.push(pick);
      last = pick;
    }
    return out.join(" ");
  }

  const LEVELS = [
    // ======================================================================
    // STAGE 1: DAYS 1–10 — MUSCLE MEMORY (80–90 characters per level)
    // ======================================================================
    {
      id: 1, day: 1, stage: 1, title: "Index Finger Anchors", type: "characters", target: 81,
      instruction: "Rest your index fingers on F and J. Keep eyes on the screen.",
      content: "f j f j fj jf ff jj fj jf ff jj f j f j fj jf ff jj f j fj jf ff jj f j fj jf ff jj"
    },
    {
      id: 2, day: 2, stage: 1, title: "Middle Finger Flow", type: "characters", target: 83,
      instruction: "Add D and K with your middle fingers while anchoring on F and J.",
      content: "d k d k dk kd fj dk fd jk df kj dk fj dk kd fd jk df kj dk fj dk kd fd jk df kj d k"
    },
    {
      id: 3, day: 3, stage: 1, title: "Ring Finger Rhythm", type: "characters", target: 83,
      instruction: "Introduce S and L using your ring fingers with steady rhythm.",
      content: "s l s l sl ls sd kl df jk sl ls sd kl df jk sl ls sd kl fj dk sl ls sd kl df jk s l"
    },
    {
      id: 4, day: 4, stage: 1, title: "Full Home Row", type: "characters", target: 85,
      instruction: "Combine all eight home row keys: A S D F and J K L ;",
      content: "a ; a ; asdf jkl; asdf jkl; dad ask lad fall sad all salad flask; ask dad; asdf jkl;"
    },
    {
      id: 5, day: 5, stage: 1, title: "Inner Home Reach", type: "characters", target: 84,
      instruction: "Stretch index fingers inward to hit G and H cleanly.",
      content: "g h fg jh gh hg glad half flag dash hash lash gash hall fall slag flash glad half fg"
    },
    {
      id: 6, day: 6, stage: 1, title: "Top Row Vowels", type: "characters", target: 85,
      instruction: "Reach up smoothly from the home row to E, I, R, and U.",
      content: "er ui re iu fire ride user read life file rule real ideal sure duke like side fair er"
    },
    {
      id: 7, day: 7, stage: 1, title: "Top Row Expansion", type: "characters", target: 86,
      instruction: "Expand across the top row with Q, W, T, Y, O, and P.",
      content: "qw ty op quit type work port play power write quote query tower pilot poetry type qwop"
    },
    {
      id: 8, day: 8, stage: 1, title: "Bottom Row Core", type: "characters", target: 86,
      instruction: "Drop down smoothly to C, V, N, and M without shifting wrists.",
      content: "cv nm vc mn cave move name mind icon coin main vine calm voice curve menu comic move nm"
    },
    {
      id: 9, day: 9, stage: 1, title: "Bottom Row Outer", type: "characters", target: 88,
      instruction: "Complete the bottom row with Z, X, B, comma, and period.",
      content: "zx b, .z xb zone box, next. calm. zxcv bnm, zero back, exit. zoom, bold. verb, mix. zxb"
    },
    {
      id: 10, day: 10, stage: 1, title: "Alphabet Consolidation", type: "characters", target: 90,
      instruction: "Blend home, top, and bottom rows in crisp short bursts.",
      content: "ask job fix map web quiz code type fast jump glad work view next zero calm bold quick step"
    },

    // ======================================================================
    // STAGE 2: DAYS 11–20 — SHORT WORDS (35–45 words per level)
    // ======================================================================
    {
      id: 11, day: 11, stage: 2, title: "Home Row Words", type: "words", target: 35,
      instruction: "Focus on smooth word transitions using 3–4 letter words.",
      pool: ["sad", "dad", "lad", "ask", "all", "fall", "hall", "glad", "half", "flag", "dash", "hash", "lash", "jade"],
      content: "sad dad lad ask all fall hall glad half flag dash hash lash jade sad ask dad lad all fall hall glad half flag dash hash lash jade sad dad lad ask all fall hall"
    },
    {
      id: 12, day: 12, stage: 2, title: "Short Words", type: "words", target: 36,
      instruction: "Build cadence with everyday 3-letter words and keywords.",
      pool: ["for", "int", "def", "var", "let", "set", "map", "run", "log", "end", "try", "new", "bit", "key"],
      content: "for int def var let set map run log end try new bit key for int def var let set map run log end try new bit key for int def var let set map run"
    },
    {
      id: 13, day: 13, stage: 2, title: "Core Code Nouns", type: "words", target: 37,
      instruction: "Type common 4-letter programming nouns without looking down.",
      pool: ["code", "list", "data", "loop", "file", "node", "tree", "byte", "port", "host", "path", "void", "type", "true"],
      content: "code list data loop file node tree byte port host path void type true code list data loop file node tree byte port host path void type true code list data loop file node tree byte port"
    },
    {
      id: 14, day: 14, stage: 2, title: "Action Verbs", type: "words", target: 38,
      instruction: "Maintain steady spacing between crisp 3–4 letter verbs.",
      pool: ["read", "save", "load", "push", "pull", "sort", "find", "copy", "edit", "send", "open", "bind", "call", "exit"],
      content: "read save load push pull sort find copy edit send open bind call exit read save load push pull sort find copy edit send open bind call exit read save load push pull sort find copy edit send"
    },
    {
      id: 15, day: 15, stage: 2, title: "Logic & Control", type: "words", target: 39,
      instruction: "Practice conditional and logical short tokens.",
      pool: ["else", "case", "when", "then", "bool", "char", "null", "none", "self", "this", "from", "into", "with", "over"],
      content: "else case when then bool char null none self this from into with over else case when then bool char null none self this from into with over else case when then bool char null none self this from"
    },
    {
      id: 16, day: 16, stage: 2, title: "Web & UI Terms", type: "words", target: 40,
      instruction: "Keep your fingers relaxed while chaining short web terms.",
      pool: ["html", "page", "link", "form", "card", "grid", "flex", "icon", "font", "size", "view", "menu", "tabs", "body"],
      content: "html page link form card grid flex icon font size view menu tabs body html page link form card grid flex icon font size view menu tabs body html page link form card grid flex icon font size view menu"
    },
    {
      id: 17, day: 17, stage: 2, title: "Data & Storage", type: "words", target: 41,
      instruction: "Drill database and memory vocabulary for clean muscle memory.",
      pool: ["disk", "json", "rows", "cols", "keys", "hash", "heap", "pool", "lock", "sync", "ping", "scan", "dump", "blob"],
      content: "disk json rows cols keys hash heap pool lock sync ping scan dump blob disk json rows cols keys hash heap pool lock sync ping scan dump blob disk json rows cols keys hash heap pool lock sync ping scan dump"
    },
    {
      id: 18, day: 18, stage: 2, title: "Git & Tooling", type: "words", target: 42,
      instruction: "Build speed on daily developer CLI commands.",
      pool: ["init", "diff", "fork", "head", "main", "tags", "test", "lint", "pack", "deps", "task", "hook", "logs", "mode"],
      content: "init diff fork head main tags test lint pack deps task hook logs mode init diff fork head main tags test lint pack deps task hook logs mode init diff fork head main tags test lint pack deps task hook logs mode"
    },
    {
      id: 19, day: 19, stage: 2, title: "Math & Metrics", type: "words", target: 44,
      instruction: "Alternate left and right hands smoothly across short words.",
      pool: ["mean", "mode", "rate", "step", "time", "fast", "slow", "high", "zero", "unit", "calc", "rank", "peak", "gain"],
      content: "mean mode rate step time fast slow high zero unit calc rank peak gain mean mode rate step time fast slow high zero unit calc rank peak gain mean mode rate step time fast slow high zero unit calc rank peak gain mean mode"
    },
    {
      id: 20, day: 20, stage: 2, title: "Stage 2 Fluency Check", type: "words", target: 45,
      instruction: "Combine 3–4 letter everyday and coding words at consistent speed.",
      pool: ["code", "loop", "data", "list", "file", "push", "pull", "sort", "find", "node", "byte", "true", "void", "main", "test", "grid"],
      content: "code loop data list file push pull sort find node byte true void main test grid code loop data list file push pull sort find node byte true void main test grid code loop data list file push pull sort find node byte true void"
    },

    // ======================================================================
    // STAGE 3: DAYS 21–30 — MEDIUM FLOW & SHIFT (50–65 words per level)
    // ======================================================================
    {
      id: 21, day: 21, stage: 3, title: "Five-Letter Flow", type: "words-shift", target: 50,
      instruction: "Stretch into smooth 5-letter lowercase words.",
      pool: ["array", "stack", "queue", "index", "value", "table", "graph", "bytes", "cache", "event", "scope", "route", "model", "layer"],
      content: "array stack queue index value table graph bytes cache event scope route model layer array stack queue index value table graph bytes cache event scope route model layer array stack queue index value table graph bytes cache event scope route model layer array stack queue index value table graph bytes"
    },
    {
      id: 22, day: 22, stage: 3, title: "Shift Key Awakening", type: "words-shift", target: 52,
      instruction: "Use the opposite-hand Shift key for crisp capital letters.",
      pool: ["String", "Public", "Return", "Class", "Method", "Object", "Input", "Output", "Static", "Double", "System", "Import"],
      content: "String Public Return Class Method Object Input Output Static Double System Import String Public Return Class Method Object Input Output Static Double System Import String Public Return Class Method Object Input Output Static Double System Import String Public Return Class Method Object Input Output Static Double System Import String Public Return Class"
    },
    {
      id: 23, day: 23, stage: 3, title: "Mixed Case Rhythm", type: "words-shift", target: 54,
      instruction: "Alternate seamlessly between lowercase and Title Case words.",
      pool: ["array", "Stack", "queue", "Queue", "value", "Value", "index", "Index", "token", "Token", "state", "State", "frame", "Frame"],
      content: "array Stack queue Queue value Value index Index token Token state State frame Frame array Stack queue Queue value Value index Index token Token state State frame Frame array Stack queue Queue value Value index Index token Token state State frame Frame array Stack queue Queue value Value index Index token Token state State"
    },
    {
      id: 24, day: 24, stage: 3, title: "Java & OOP Essentials", type: "words-shift", target: 56,
      instruction: "Drill 5–6 letter object-oriented keywords with exact casing.",
      pool: ["Class", "Public", "Static", "Method", "Object", "Extend", "Super", "Final", "Switch", "Break", "Throw", "Catch", "Import", "Module"],
      content: "Class Public Static Method Object Extend Super Final Switch Break Throw Catch Import Module Class Public Static Method Object Extend Super Final Switch Break Throw Catch Import Module Class Public Static Method Object Extend Super Final Switch Break Throw Catch Import Module Class Public Static Method Object Extend Super Final Switch Break Throw Catch Import Module"
    },
    {
      id: 25, day: 25, stage: 3, title: "Six-Letter Velocity", type: "words-shift", target: 57,
      instruction: "Build endurance across 6-letter technical words.",
      pool: ["string", "number", "filter", "reduce", "branch", "commit", "merged", "server", "client", "socket", "stream", "buffer", "schema", "record"],
      content: "string number filter reduce branch commit merged server client socket stream buffer schema record string number filter reduce branch commit merged server client socket stream buffer schema record string number filter reduce branch commit merged server client socket stream buffer schema record string number filter reduce branch commit merged server client socket stream buffer schema record string"
    },
    {
      id: 26, day: 26, stage: 3, title: "PascalCase Identifiers", type: "words-shift", target: 58,
      instruction: "Practice mid-word Shift presses for PascalCase and camelCase.",
      pool: ["ArrayList", "HashMap", "TreeSet", "NodeItem", "UserBox", "DataRow", "KeyCode", "FilePath", "SortKey", "TaskList"],
      content: "ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath SortKey TaskList ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath SortKey TaskList ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath SortKey TaskList ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath SortKey TaskList ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath SortKey TaskList ArrayList HashMap TreeSet NodeItem UserBox DataRow KeyCode FilePath"
    },
    {
      id: 27, day: 27, stage: 3, title: "API & Network Flow", type: "words-shift", target: 60,
      instruction: "Keep Shift transitions effortless across uppercase and lowercase.",
      pool: ["Status", "Header", "Cookie", "Origin", "Method", "Router", "Proxy", "Secure", "Verify", "Access", "Upload", "Stream"],
      content: "Status Header Cookie Origin Method Router Proxy Secure Verify Access Upload Stream Status Header Cookie Origin Method Router Proxy Secure Verify Access Upload Stream Status Header Cookie Origin Method Router Proxy Secure Verify Access Upload Stream Status Header Cookie Origin Method Router Proxy Secure Verify Access Upload Stream Status Header Cookie Origin Method Router Proxy Secure Verify Access Upload Stream"
    },
    {
      id: 28, day: 28, stage: 3, title: "Data Structures Mix", type: "words-shift", target: 61,
      instruction: "Maintain 95%+ accuracy while mixing capitalized types and lower nouns.",
      pool: ["Vector", "vector", "Matrix", "matrix", "Cursor", "cursor", "Binary", "binary", "Search", "search", "Sorted", "sorted"],
      content: "Vector vector Matrix matrix Cursor cursor Binary binary Search search Sorted sorted Vector vector Matrix matrix Cursor cursor Binary binary Search search Sorted sorted Vector vector Matrix matrix Cursor cursor Binary binary Search search Sorted sorted Vector vector Matrix matrix Cursor cursor Binary binary Search search Sorted sorted Vector vector Matrix matrix Cursor cursor Binary binary Search search Sorted sorted Vector"
    },
    {
      id: 29, day: 29, stage: 3, title: "Clean Code Phrases", type: "words-shift", target: 63,
      instruction: "Type short developer phrases with natural capitalization.",
      pool: ["Build", "clean", "Logic", "first", "Check", "Input", "Parse", "Token", "Write", "Tests", "Merge", "Ready"],
      content: "Build clean Logic first Check Input Parse Token Write Tests Merge Ready Build clean Logic first Check Input Parse Token Write Tests Merge Ready Build clean Logic first Check Input Parse Token Write Tests Merge Ready Build clean Logic first Check Input Parse Token Write Tests Merge Ready Build clean Logic first Check Input Parse Token Write Tests Merge Ready Build clean Logic"
    },
    {
      id: 30, day: 30, stage: 3, title: "Stage 3 Shift Mastery", type: "words-shift", target: 65,
      instruction: "Demonstrate fluid 5–6 letter flow and accurate Shift control.",
      pool: ["String", "array", "Public", "stack", "Return", "Class", "Method", "Object", "Input", "Output", "Filter", "Stream", "Cache", "Index"],
      content: "String array Public stack Return Class Method Object Input Output Filter Stream Cache Index String array Public stack Return Class Method Object Input Output Filter Stream Cache Index String array Public stack Return Class Method Object Input Output Filter Stream Cache Index String array Public stack Return Class Method Object Input Output Filter Stream Cache Index String array Public stack Return Class Method Object Input"
    },

    // ======================================================================
    // STAGE 4: DAYS 31–40 — SYNTAX & SYMBOLS (65–85 words/tokens per level)
    // ======================================================================
    {
      id: 31, day: 31, stage: 4, title: "Long Identifiers", type: "syntax", target: 66,
      instruction: "Type 7+ letter programming words cleanly without rushing.",
      pool: ["function", "variable", "algorithm", "structure", "interface", "component", "namespace", "parameter", "iteration", "exception"],
      content: "function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component namespace parameter iteration exception function variable algorithm structure interface component"
    },
    {
      id: 32, day: 32, stage: 4, title: "Number Row Precision", type: "syntax", target: 68,
      instruction: "Reach cleanly to the number row while keeping your home-row anchor.",
      pool: ["100", "256", "512", "1024", "404", "200", "500", "port80", "v2", "step1", "day32", "base16", "utf8", "x64"],
      content: "100 256 512 1024 404 200 500 port80 v2 step1 day32 base16 utf8 x64 100 256 512 1024 404 200 500 port80 v2 step1 day32 base16 utf8 x64 100 256 512 1024 404 200 500 port80 v2 step1 day32 base16 utf8 x64 100 256 512 1024 404 200 500 port80 v2 step1 day32 base16 utf8 x64 100 256 512 1024 404 200 500 port80 v2 step1 day32 base16"
    },
    {
      id: 33, day: 33, stage: 4, title: "Parentheses & Calls", type: "syntax", target: 70,
      instruction: "Master Shift + 9 and Shift + 0 for clean function signatures.",
      pool: ["()", "init()", "sort(arr)", "len(items)", "print(val)", "search(key)", "run(10)", "sum(a, b)", "parse(str)", "build()"],
      content: "() init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key) run(10) sum(a, b) parse(str) build() () init() sort(arr) len(items) print(val) search(key)"
    },
    {
      id: 34, day: 34, stage: 4, title: "Curly Braces & Blocks", type: "syntax", target: 72,
      instruction: "Drill { and } with your right pinky plus Shift.",
      pool: ["{}", "if{}", "else{}", "return{};", "{id:1}", "{ok:true}", "fn(){}", "try{}", "catch{}"],
      content: "{} { } if {} else {} return {}; { id: 1 } { ok: true } fn() {} try {} catch {} {} { } if {} else {} return {}; { id: 1 } { ok: true } fn() {} try {} catch {} {} { } if {} else {} return {}; { id: 1 } { ok: true } fn() {} try {} catch {} {} {}"
    },
    {
      id: 35, day: 35, stage: 4, title: "Brackets & Indexing", type: "syntax", target: 74,
      instruction: "Practice square brackets [ ] for arrays, slices, and dictionaries.",
      pool: ["[]", "[0]", "arr[i]", "matrix[r][c]", "nums[1..5]", "list[mid]", "map['key']", "data[42]", "grid[x]", "items[-1]"],
      content: "[] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c] nums[1..5] list[mid] map['key'] data[42] grid[x] items[-1] [] [0] arr[i] matrix[r][c]"
    },
    {
      id: 36, day: 36, stage: 4, title: "Equality & Comparison", type: "syntax", target: 75,
      instruction: "Focus on ==, !=, <=, >=, and === without double-tapping errors.",
      pool: ["==", "!=", "===", "!==", "<=", ">=", "a==b", "x!=0", "i<=n", "count>=1", "flag===true", "id!==null"],
      content: "== != === !== <= >= a == b x != 0 i <= n count >= 1 flag === true id !== null == != === !== <= >= a == b x != 0 i <= n count >= 1 flag === true id !== null == != === !== <= >= a == b x != 0 i <= n count >= 1 flag === true id !== null == != ==="
    },
    {
      id: 37, day: 37, stage: 4, title: "Assignment & Arrows", type: "syntax", target: 78,
      instruction: "Drill compound operators (+=, -=, *=) and arrow tokens (->, =>, ::).",
      pool: ["+=", "-=", "*=", "->", "=>", "::", "sum+=x;", "idx-=1;", "fn=>val", "std::vector", "node->next", "arr.map(x=>x*2)"],
      content: "+= -= *= -> => :: sum += x; idx -= 1; fn => val std::vector node->next arr.map(x => x * 2) += -= *= -> => :: sum += x; idx -= 1; fn => val std::vector node->next arr.map(x => x * 2) += -= *= -> => :: sum += x; idx -= 1; fn => val std::vector node->next arr.map(x => x * 2) += -= *= -> => ::"
    },
    {
      id: 38, day: 38, stage: 4, title: "Strings & Quotes", type: "syntax", target: 80,
      instruction: "Balance single quotes, double quotes, backticks, and colons.",
      pool: ["\"hello\"", "'world'", "`user_${id}`", "key: \"val\"", "url: '/api'", "port: 8080", "status: \"ok\"", "err: '404'"],
      content: "\"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world' `user_${id}` key: \"val\" url: '/api' port: 8080 status: \"ok\" err: '404' \"hello\" 'world'"
    },
    {
      id: 39, day: 39, stage: 4, title: "Boolean & Bitwise Logic", type: "syntax", target: 80,
      instruction: "Combine &&, ||, !, &, |, and % in realistic expressions.",
      pool: ["&&", "||", "!ready", "a&&b", "x||y", "n%2==0", "(a&b)|c", "valid&&!empty", "i<len&&ok", "rem=val%10;"],
      content: "&& || !ready a && b x || y n % 2 == 0 (a & b) | c valid && !empty i < len && ok rem = val % 10; && || !ready a && b x || y n % 2 == 0 (a & b) | c valid && !empty i < len && ok rem = val % 10; && || !ready a && b x || y n % 2 == 0 (a & b) | c valid"
    },
    {
      id: 40, day: 40, stage: 4, title: "Stage 4 Syntax Gauntlet", type: "syntax", target: 84,
      instruction: "Combine long identifiers, numbers, brackets, and operators smoothly.",
      pool: ["function", "algorithm", "structure", "{}", "[]", "()", "!=", "==", "+=", "->", "::", "arr[mid]==target", "count+=1;", "std::sort(v.begin(),v.end());"],
      content: "function algorithm structure { } [ ] ( ) != == += -> :: arr[mid] == target count += 1; std::sort(v.begin(), v.end()); function algorithm structure { } [ ] ( ) != == += -> :: arr[mid] == target count += 1; std::sort(v.begin(), v.end()); function algorithm structure { } [ ] ( ) != == += -> :: arr[mid] == target count += 1; std::sort(v.begin(), v.end()); function algorithm structure { } [ ]"
    },

    // ======================================================================
    // STAGE 5: DAYS 41–50 — MASTER CODER (90–130 words, Tab/Enter code)
    // ======================================================================
    {
      id: 41, day: 41, stage: 5, title: "Python: Binary Search", type: "code", target: 94,
      instruction: "Use Tab (4 spaces) for indentation and Enter for new lines.",
      content:
`def binary_search(arr, target):
    left = 0
    right = len(arr) - 1

    while left <= right:
        mid = left + (right - left) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

def lower_bound(arr, target):
    left = 0
    right = len(arr)
    while left < right:
        mid = left + (right - left) // 2
        if arr[mid] < target:
            left = mid + 1
        else:
            right = mid
    return left

nums = [2, 5, 8, 12, 16, 23, 38]
print(binary_search(nums, 16), lower_bound(nums, 16))`
    },
    {
      id: 42, day: 42, stage: 5, title: "Java: Array Traversal & Stats", type: "code", target: 96,
      instruction: "Practice Java braces, types, semicolons, and 4-space indentation.",
      content:
`public class ArrayStats {
    public static int findMax(int[] nums) {
        if (nums == null || nums.length == 0) {
            return -1;
        }
        int best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            if (nums[i] > best) {
                best = nums[i];
            }
        }
        return best;
    }

    public static int findMin(int[] nums) {
        if (nums == null || nums.length == 0) {
            return -1;
        }
        int lowest = nums[0];
        for (int i = 1; i < nums.length; i++) {
            if (nums[i] < lowest) {
                lowest = nums[i];
            }
        }
        return lowest;
    }
}`
    },
    {
      id: 43, day: 43, stage: 5, title: "Python: Quick Sort & Partition", type: "code", target: 100,
      instruction: "Master list comprehensions, recursion, and in-place swapping.",
      content:
`def quick_sort(items):
    if len(items) <= 1:
        return items

    pivot = items[len(items) // 2]
    left = [x for x in items if x < pivot]
    middle = [x for x in items if x == pivot]
    right = [x for x in items if x > pivot]

    return quick_sort(left) + middle + quick_sort(right)

def is_sorted(items):
    for idx in range(1, len(items)):
        if items[idx - 1] > items[idx]:
            return False
    return True

sample = [42, 7, 19, 3, 25, 11, 88, 14, 60, 2]
ordered = quick_sort(sample)
if is_sorted(ordered) and len(ordered) == len(sample):
    print("Sorted items:", ordered, "Min:", ordered[0], "Max:", ordered[-1])`
    },
    {
      id: 44, day: 44, stage: 5, title: "Java: Stack Implementation", type: "code", target: 104,
      instruction: "Type a clean array-backed Stack class in Java.",
      content:
`public class IntStack {
    private int[] data;
    private int top = -1;

    public IntStack(int capacity) {
        this.data = new int[capacity];
    }

    public boolean isEmpty() {
        return top == -1;
    }

    public boolean isFull() {
        return top + 1 == data.length;
    }

    public int size() {
        return top + 1;
    }

    public void push(int value) {
        if (!isFull()) {
            data[++top] = value;
        }
    }

    public int pop() {
        return !isEmpty() ? data[top--] : -1;
    }

    public int peek() {
        return !isEmpty() ? data[top] : -1;
    }

    public void clear() {
        top = -1;
    }
}`
    },
    {
      id: 45, day: 45, stage: 5, title: "Python: Linked List Operations", type: "code", target: 108,
      instruction: "Focus on dunder methods, pointers, and clean indentation.",
      content:
`class ListNode:
    def __init__(self, val=0, next_node=None):
        self.val = val
        self.next = next_node

def reverse_list(head):
    prev = None
    curr = head
    while curr is not None:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev

def find_middle(head):
    slow = head
    fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
    return slow

def list_length(head):
    count = 0
    curr = head
    while curr is not None:
        count += 1
        curr = curr.next
    return count

def contains_value(head, target):
    curr = head
    while curr is not None:
        if curr.val == target:
            return True
        curr = curr.next
    return False`
    },
    {
      id: 46, day: 46, stage: 5, title: "DSA: Queue with Two Stacks", type: "code", target: 106,
      instruction: "Keep your rhythm steady across method signatures and loops.",
      content:
`class FastQueue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def is_empty(self):
        return len(self.inbox) == 0 and len(self.outbox) == 0

    def enqueue(self, item):
        self.inbox.append(item)

    def _shift_stacks(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def dequeue(self):
        self._shift_stacks()
        if self.outbox:
            return self.outbox.pop()
        return None

    def peek(self):
        self._shift_stacks()
        if self.outbox:
            return self.outbox[-1]
        return None

    def size(self):
        return len(self.inbox) + len(self.outbox)

    def clear(self):
        self.inbox.clear()
        self.outbox.clear()

    def drain_all(self):
        items = []
        while not self.is_empty():
            items.append(self.dequeue())
        return items

queue = FastQueue()
for num in [10, 20, 30, 40, 50]:
    queue.enqueue(num)
first = queue.peek()
drained = queue.drain_all()
print("First:", first, "Drained:", drained, "Empty:", queue.is_empty())`
    },
    {
      id: 47, day: 47, stage: 5, title: "Java: Binary Search Tree", type: "code", target: 116,
      instruction: "Handle nested conditionals and recursive returns in Java.",
      content:
`class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode(int val) {
        this.val = val;
    }

    static TreeNode insert(TreeNode root, int key) {
        if (root == null) {
            return new TreeNode(key);
        }
        if (key < root.val) {
            root.left = insert(root.left, key);
        } else if (key > root.val) {
            root.right = insert(root.right, key);
        }
        return root;
    }

    static boolean contains(TreeNode root, int key) {
        if (root == null) {
            return false;
        }
        if (root.val == key) {
            return true;
        }
        return key < root.val ? contains(root.left, key) : contains(root.right, key);
    }
}`
    },
    {
      id: 48, day: 48, stage: 5, title: "Technical Prose: System Design", type: "prose", target: 118,
      instruction: "Shift gears into dense engineering prose with numbers and punctuation.",
      content:
        "Modern distributed systems rely on idempotent APIs, consistent hashing, and exponential backoff to survive partial network failures without corrupting state. When a primary database shard reaches 80% CPU utilization, read replicas absorb analytical queries while partitioned message queues buffer asynchronous writes at 12,000 events per second. Circuit breakers isolate slow downstream dependencies within 150 milliseconds, preventing cascading thread exhaustion across stateless microservices. Observability pipelines correlate structured JSON logs, distributed trace spans, and p99 latency histograms across 24 availability zones so on-call engineers can pinpoint root causes rapidly, execute zero-downtime rollbacks, and preserve strict 99.99% service level objectives."
    },
    {
      id: 49, day: 49, stage: 5, title: "Python: Merge Sort Algorithm", type: "code", target: 118,
      instruction: "Complete a full divide-and-conquer Merge Sort with clean syntax.",
      content:
`def merge_arrays(left, right):
    result = []
    i = 0
    j = 0

    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1

    while i < len(left):
        result.append(left[i])
        i += 1

    while j < len(right):
        result.append(right[j])
        j += 1

    return result

def merge_sort(arr):
    if len(arr) <= 1:
        return arr

    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge_arrays(left, right)

values = [38, 27, 43, 3, 9, 82, 10, 15, 64]
sorted_values = merge_sort(values)
print("Merge sorted output:", sorted_values)`
    },
    {
      id: 50, day: 50, stage: 5, title: "Master Coder Capstone", type: "code", target: 128,
      instruction: "Final Day 50 challenge: Java + algorithmic two-pointer precision.",
      content:
`public class MasterCapstone {
    public static int[] twoSumSorted(int[] nums, int target) {
        int left = 0;
        int right = nums.length - 1;

        while (left < right) {
            int sum = nums[left] + nums[right];
            if (sum == target) {
                return new int[] { left, right };
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[] { -1, -1 };
    }

    public static int maxWaterArea(int[] height) {
        int left = 0;
        int right = height.length - 1;
        int best = 0;
        while (left < right) {
            int width = right - left;
            int minH = Math.min(height[left], height[right]);
            best = Math.max(best, width * minH);
            if (height[left] < height[right]) {
                left++;
            } else {
                right--;
            }
        }
        return best;
    }
}`
    }
  ];

  // ========================================================================
  // PRACTICE ARENA POOLS (5 Difficulties)
  // ========================================================================
  const PRACTICE_POOLS = {
    "very-easy": [
      "sad dad ask lad fall hall glad half flag dash jade ask all sad dad",
      "for int def var let set map run log end try new bit key code list",
      "open save load read push pull sort find copy edit file node tree",
      "home row keys flow fast when your hands stay calm and steady now"
    ],
    "easy": [
      "Good code starts with clear names, short loops, and simple data structures.",
      "Every clean commit makes testing, review, and debugging much easier for the team.",
      "Arrays store values side by side in memory so index lookup stays fast and direct.",
      "Practice slow accuracy first because smooth rhythm builds lasting typing speed."
    ],
    "moderate": [
      "The Function parses each String token, checks Public state, and returns an Object with valid Output.",
      "A HashMap lookup averages O(1) time, while Binary Search divides a sorted ArrayList in half each step.",
      "Clean Architecture separates Input validation from business Logic so Unit Tests run without a Database.",
      "Version 2.4 introduces faster Buffer streaming, safer Error handling, and zero-downtime Server restarts."
    ],
    "hard": [
      "if (arr[mid] == target) { return mid; } else if (arr[mid] < target) { left = mid + 1; } else { right = mid - 1; }",
      "const res = items.filter(x => x.active && x.score >= 90).map(x => `${x.id}:${x.name}`);",
      "std::unordered_map<std::string, int> counts; for (const auto& token : tokens) { counts[token] += 1; }",
      "SELECT user_id, COUNT(*) AS total FROM sessions WHERE accuracy >= 95.0 GROUP BY user_id ORDER BY total DESC;"
    ],
    "advanced": [
`def dijkstra(graph, start):
    dist = {node: float('inf') for node in graph}
    dist[start] = 0
    queue = [(0, start)]
    while queue:
        curr_d, u = min(queue)
        queue.remove((curr_d, u))
        for v, w in graph[u]:
            if curr_d + w < dist[v]:
                dist[v] = curr_d + w
                queue.append((dist[v], v))
    return dist`,
`public class LRUCache {
    private final int capacity;
    private final java.util.LinkedHashMap<Integer, Integer> map;

    public LRUCache(int capacity) {
        this.capacity = capacity;
        this.map = new java.util.LinkedHashMap<>(capacity, 0.75f, true);
    }

    public int get(int key) {
        return map.getOrDefault(key, -1);
    }
}`,
      "High-throughput telemetry pipelines aggregate 45,200 metrics/sec across 16 shards using CRC-32 checksums, ring buffers [0..4095], and lock-free atomic counters (CAS != null) before flushing compressed Parquet batches to object storage."
    ]
  };

  // ========================================================================
  // GRAND FINAL CERTIFICATION EXAM CONTENT (10-Minute Mixed Mastery)
  // ========================================================================
  const FINAL_EXAM_TEXT =
`Software craftsmanship blends clear communication, disciplined problem solving, and fluent execution at the keyboard. In 2026, engineers routinely transition from writing architectural notes to implementing high-reliability algorithms under strict latency budgets of 15ms or less.

def validate_metrics(records, min_wpm=25, min_acc=85.0):
    passed = []
    for item in records:
        if item["wpm"] >= min_wpm and item["accuracy"] >= min_acc:
            passed.append({
                "id": item["id"],
                "tier": "Elite" if item["wpm"] >= 65 and item["accuracy"] >= 95 else "Certified"
            })
    return passed

public class BinarySearchEngine {
    public static int search(int[] sorted, int target) {
        int low = 0;
        int high = sorted.length - 1;
        while (low <= high) {
            int mid = low + ((high - low) >>> 1);
            if (sorted[mid] == target) {
                return mid;
            } else if (sorted[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return -1;
    }
}

Always verify edge cases: empty arrays [], null pointers != safe values, integer overflow (low + high) / 2, and UTF-8 encoding across API boundaries -> status: 200 OK.`;

  global.TypeMasterData = {
    STAGES,
    LEVELS,
    PRACTICE_POOLS,
    FINAL_EXAM_TEXT,
    buildFromPool
  };
})(window);
