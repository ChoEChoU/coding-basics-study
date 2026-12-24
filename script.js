(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------- 1. 첫 화면 채팅 애니메이션 ---------- */
  function setupChat() {
    var chat = document.getElementById("chat");
    var typed = document.getElementById("chat-typed");
    if (!chat || !typed) return;

    // 움직임 줄이기 설정이면 처음부터 전부 보여줌 (HTML 그대로)
    if (reduceMotion) return;

    var msgs = Array.prototype.slice.call(chat.querySelectorAll("[data-step]"));
    var fullText = typed.getAttribute("data-text") || "";

    chat.classList.add("is-animating");
    typed.textContent = "";

    var started = false;
    function run() {
      if (started) return;
      started = true;
      play();
    }

    async function play() {
      await sleep(500);
      for (var i = 0; i < msgs.length; i++) {
        var m = msgs[i];
        if (m.classList.contains("msg--ai")) {
          m.classList.add("is-typing");
          await sleep(900);
          m.classList.remove("is-typing");
          m.classList.add("is-shown");
          await sleep(700);
        } else {
          m.classList.add("is-shown");
          await sleep(i === 4 ? 1300 : 900); // 밤 12시 37분 메시지 전에 조금 더 쉼
        }
      }
      await sleep(400);
      var chars = Array.from(fullText);
      for (var c = 0; c < chars.length; c++) {
        typed.textContent += chars[c];
        await sleep(chars[c] === " " ? 60 : 130);
      }
      await sleep(300);
      chat.classList.add("is-done");
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { run(); io.disconnect(); }
        });
      }, { threshold: 0.3 });
      io.observe(chat);
    } else {
      run();
    }
  }

  /* ---------- 2. 직접 고쳐보기 ---------- */
  var TARGET_FILE = "12월매출.xlsx";

  function cleanFileName(value) {
    var quotes = /^[\s"'`“”‘’]+|[\s"'`“”‘’]+$/g;
    return String(value).normalize("NFC").replace(quotes, "").trim();
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildTable() {
    var rows = [
      ["0", "12/01", "아메리카노", "42", "189,000"],
      ["1", "12/01", "카페라테", "31", "155,000"],
      ["2", "12/02", "아메리카노", "38", "171,000"],
      ["3", "12/02", "바닐라라테", "17", "93,500"]
    ];
    var table = el("table", "df");
    var caption = el("caption", "sr-only", "12월매출.xlsx 내용");
    table.appendChild(caption);

    var thead = el("thead");
    var hr = el("tr");
    ["", "날짜", "메뉴", "수량", "매출"].forEach(function (h) {
      var th = el("th", null, h);
      th.scope = "col";
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el("tbody");
    rows.forEach(function (r) {
      var tr = el("tr");
      var th = el("th", null, r[0]);
      th.scope = "row";
      tr.appendChild(th);
      r.slice(1).forEach(function (v) { tr.appendChild(el("td", null, v)); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    return table;
  }

  function setupFix() {
    var form = document.getElementById("fix-form");
    var input = document.getElementById("fix-input");
    var output = document.getElementById("fix-output");
    var result = document.getElementById("fix-result");
    if (!form || !input || !output || !result) return;

    // 입력한 길이에 맞게 입력칸 폭 조절
    var mirror = el("span");
    mirror.setAttribute("aria-hidden", "true");
    mirror.style.cssText = "position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0;";
    document.body.appendChild(mirror);

    function fitInput() {
      var cs = getComputedStyle(input);
      mirror.style.font = cs.font;
      mirror.style.letterSpacing = cs.letterSpacing;
      mirror.textContent = input.value || "  ";
      var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
      input.style.width = Math.ceil(mirror.getBoundingClientRect().width + pad + 6) + "px";
    }
    input.addEventListener("input", fitInput);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitInput);
    fitInput();

    var running = false;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (running) return;
      running = true;

      var raw = input.value;
      var name = cleanFileName(raw);
      var ok = name === TARGET_FILE;

      output.innerHTML = "";
      result.innerHTML = "";
      result.className = "fix__result";
      output.appendChild(el("pre", "output__running", "실행 중..."));
      await sleep(reduceMotion ? 0 : 450);
      output.innerHTML = "";

      if (ok) {
        input.removeAttribute("aria-invalid");
        output.appendChild(buildTable());

        result.classList.add("is-right");
        result.appendChild(el("p", null, "방금 에러를 직접 고쳤어요. 5주 동안 이런 걸 같이 해요."));
        var link = el("a", "btn", "지원하기");
        link.href = "#apply";
        result.appendChild(link);
      } else {
        input.setAttribute("aria-invalid", "true");
        var shown = name.replace(/'/g, "\\'");
        output.appendChild(el("pre", "output__error",
          "Traceback (most recent call last):\n" +
          "  File \"분석.ipynb\", line 3, in <module>\n" +
          "FileNotFoundError: [Errno 2] No such file or directory: '" + shown + "'"));

        result.classList.add("is-wrong");
        result.appendChild(el("p", null, "폴더에 있는 파일 이름을 다시 볼까요?"));
      }
      running = false;
    });
  }

  /* ---------- 7. 지원 폼 ---------- */
  function setupForm() {
    var form = document.getElementById("apply-form");
    if (!form) return;

    var timesValue = document.getElementById("times-value");
    var alertBox = document.getElementById("form-alert");
    var submitBtn = document.getElementById("submit-btn");
    var successUrl = new URL("success.html", window.location.href).href;

    var SEND_TIMEOUT = 25000; // 이 시간 안에 답이 없으면 다시 시도 안내
    var SLOW_NOTICE = 6000;   // 이 시간이 지나면 '조금 오래 걸려요' 안내
    var sending = false;

    function showAlert(msg) {
      alertBox.textContent = msg;
      alertBox.hidden = false;
    }

    function setSending(on, label) {
      sending = on;
      submitBtn.disabled = on;
      submitBtn.textContent = label || (on ? "보내는 중..." : "지원서 보내기");
    }

    async function send() {
      var data = Object.fromEntries(new FormData(form));

      // 스팸 방지 칸이 체크됐으면 봇: 보내지 않고 완료 화면으로
      if (form.querySelector("#botcheck").checked) {
        window.location.href = successUrl;
        return;
      }
      if (!data.access_key || data.access_key.indexOf("YOUR_") === 0) {
        showAlert("지원서 받는 설정이 아직 안 끝났어요. 운영자에게 알려주세요.");
        console.error("Web3Forms access_key가 비어 있어요. index.html의 access_key 값을 바꾸세요.");
        return;
      }

      setSending(true);
      alertBox.hidden = true;
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, SEND_TIMEOUT);
      var slow = setTimeout(function () {
        showAlert("조금 오래 걸리고 있어요. 이 화면을 닫지 말고 잠시만 기다려 주세요.");
      }, SLOW_NOTICE);

      try {
        var res = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(data),
          signal: controller.signal
        });
        var json = await res.json().catch(function () { return {}; });
        if (res.ok && json.success) {
          window.location.href = successUrl;
          return;
        }
        console.error("Web3Forms 응답:", res.status, json);
        showAlert("지원서를 보내지 못했어요. 잠시 후 다시 눌러주세요.");
      } catch (err) {
        console.error("지원서 전송 실패:", err);
        showAlert(err.name === "AbortError"
          ? "응답이 너무 늦어요. 잠시 후 다시 눌러주세요. 쓴 내용은 그대로 있어요."
          : "인터넷 연결을 확인하고 다시 눌러주세요. 쓴 내용은 그대로 있어요.");
      } finally {
        clearTimeout(timer);
        clearTimeout(slow);
      }
      setSending(false);
    }

    var fields = Array.prototype.slice.call(form.querySelectorAll("[data-required]"));

    function errorEl(field) { return field.querySelector(".field__error"); }

    function checkField(field) {
      var type = field.getAttribute("data-required");
      var msg = "";
      if (type === "text") {
        var input = field.querySelector("input, textarea");
        var pattern = field.getAttribute("data-pattern");
        if (!input.value.trim()) {
          var label = field.querySelector(".field__label").childNodes[0].textContent.replace(/\s*\(.*\)\s*$/, "").trim();
          msg = label + (/[가-힣]/.test(label) && hasBatchim(label) ? "을" : "를") + " 적어주세요.";
        } else if (pattern && !new RegExp(pattern).test(input.value.trim())) {
          msg = field.getAttribute("data-pattern-error");
        }
      } else if (type === "radio") {
        if (!field.querySelector("input[type=radio]:checked")) msg = field.getAttribute("data-error");
      } else if (type === "checkbox") {
        if (!field.querySelector("input[type=checkbox]:checked")) msg = field.getAttribute("data-error");
      } else if (type === "consent") {
        if (!field.querySelector("input[type=checkbox]").checked) msg = field.getAttribute("data-error");
      }
      showError(field, msg);
      return !msg;
    }

    function hasBatchim(word) {
      var code = word.charCodeAt(word.length - 1) - 0xAC00;
      return code >= 0 && code <= 11171 && code % 28 !== 0;
    }

    function showError(field, msg) {
      var err = errorEl(field);
      var controls = field.querySelectorAll("input, textarea");
      if (msg) {
        err.textContent = msg;
        err.hidden = false;
        field.classList.add("is-invalid");
        controls.forEach(function (c) { c.setAttribute("aria-invalid", "true"); });
        if (field.tagName === "FIELDSET") {
          if (!err.id) err.id = "err-" + Math.random().toString(36).slice(2, 8);
          field.setAttribute("aria-describedby", err.id);
        }
      } else {
        err.textContent = "";
        err.hidden = true;
        field.classList.remove("is-invalid");
        controls.forEach(function (c) { c.removeAttribute("aria-invalid"); });
      }
    }

    // 고치면 바로 에러 문구 지우기
    fields.forEach(function (field) {
      var handler = function () {
        if (field.classList.contains("is-invalid")) checkField(field);
      };
      field.addEventListener("input", handler);
      field.addEventListener("change", handler);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;

      // 시간대 체크박스를 요일별로 묶어 하나의 값으로: "월(13~16시, 19~22시) / 수(16~19시)"
      var byDay = {};
      var order = [];
      Array.prototype.slice.call(form.querySelectorAll("[data-time]:checked")).forEach(function (c) {
        var d = c.getAttribute("data-day");
        if (!byDay[d]) { byDay[d] = []; order.push(d); }
        byDay[d].push(c.value);
      });
      timesValue.value = order.map(function (d) { return d + "(" + byDay[d].join(", ") + ")"; }).join(" / ");

      var firstBad = null;
      var badCount = 0;
      fields.forEach(function (field) {
        if (!checkField(field)) {
          badCount++;
          if (!firstBad) firstBad = field;
        }
      });

      if (firstBad) {
        showAlert("빠진 칸이 " + badCount + "개 있어요. 빨간 안내를 확인해 주세요.");
        var focusTarget = firstBad.querySelector("input:not([type=hidden]), textarea");
        if (focusTarget) {
          focusTarget.focus({ preventScroll: true });
          firstBad.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }
        return;
      }

      send();
    });

    // 뒤로가기로 돌아왔을 때 버튼 되살리기
    window.addEventListener("pageshow", function () {
      setSending(false);
    });
  }

  /* ---------- 하단 고정 지원 버튼 ---------- */
  function setupSticky() {
    var sticky = document.getElementById("sticky-cta");
    var apply = document.getElementById("apply");
    var heroCta = document.getElementById("hero-cta");
    if (!sticky || !apply || !("IntersectionObserver" in window)) return;

    var formVisible = false;
    var heroVisible = true;

    function update() {
      var hide = formVisible || heroVisible;
      sticky.classList.toggle("is-hidden", hide);
      if (hide) sticky.setAttribute("tabindex", "-1");
      else sticky.removeAttribute("tabindex");
    }

    new IntersectionObserver(function (entries) {
      formVisible = entries[0].isIntersecting;
      update();
    }, { rootMargin: "0px 0px -15% 0px" }).observe(apply);

    if (heroCta) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        update();
      }).observe(heroCta);
    }
    update();
  }

  setupChat();
  setupFix();
  setupForm();
  setupSticky();
})();
