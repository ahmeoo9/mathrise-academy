/* MathRise Academy: in-site registration. Endpoint is set in config.js. */
(function () {
  "use strict";
  var cfg = window.MATHRISE_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var endpoint = String(cfg.appsScriptUrl || "").trim();
  if (!/^https:\/\/script\.google\.com\/(a\/[^/]+\/)?(macros\/)?.*\/exec$/.test(endpoint)) endpoint = "";

  var dialog = $("#regDialog"), form = $("#regForm"), back = $("#back"), next = $("#next");
  var success = $("#success"), failure = $("#failure"), progress = $("#regProgress");
  var NAMES = ["Student", "Parent", "Program", "Preferences", "Review"];
  var HELP = "Not sure — help me choose";
  var TIMEOUT = 30000;
  var step = 1, returnToReview = false, sending = false, done = false, opener = null, closeTimer;
  var lastSignature = "", submissionId = "";

  /* ---------- values and validation ---------- */
  function val(name) {
    var els = form.elements[name];
    if (!els) return "";
    if (els.type === "checkbox") return els.checked;
    return String(els.value || "").trim();
  }
  function setRadio(name, value) {
    $$('input[name="' + name + '"]', form).forEach(function (r) { r.checked = r.value === value; });
  }
  function phone(raw) {
    var v = raw.replace(/[\s\-().]/g, "");
    if (/^[6-9]\d{9}$/.test(v)) return "+91" + v;
    if (/^0[6-9]\d{9}$/.test(v)) return "+91" + v.slice(1);
    if (/^91[6-9]\d{9}$/.test(v)) return "+" + v;
    if (/^\+91/.test(v)) return /^\+91[6-9]\d{9}$/.test(v) ? v : "";
    return /^\+[1-9]\d{7,14}$/.test(v) ? v : "";
  }
  function isName(v) { return v.length >= 2 && !/[\d<>@]/.test(v); }
  function track(program) { return /^SSC/.test(program) ? "SSC" : /^Intermediate/.test(program) ? "Intermediate" : ""; }

  var rules = {
    1: {
      studentName: function (v) { return isName(v) ? "" : "Please enter the student’s full name."; },
      studentClass: function (v) { return v ? "" : "Please choose the current class."; }
    },
    2: {
      parentName: function (v) { return isName(v) ? "" : "Please enter a parent or guardian name."; },
      whatsapp: function (v) { return phone(v) ? "" : "Enter a 10-digit mobile number, or include the country code with +."; },
      email: function (v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "This email address looks incomplete."; }
    },
    3: { program: function (v) { return v ? "" : "Please choose a program, or ask us to help."; } },
    4: {
      interest: function (v) { return v ? "" : "Please tell us what you are interested in."; },
      timing: function (v) { return v ? "" : "Please choose a preferred timing."; }
    },
    5: { consent: function (v) { return v ? "" : "Please tick the box to continue."; } }
  };

  function showError(name, message) {
    var out = $("#e-" + name), box = out.closest(".field");
    out.textContent = message;
    box.classList.toggle("bad", !!message);
    $$('[name="' + name + '"]', form).forEach(function (el) { el.setAttribute("aria-invalid", String(!!message)); });
  }
  function validate(n) {
    var first = null;
    Object.keys(rules[n]).forEach(function (name) {
      var message = rules[n][name](val(name));
      showError(name, message);
      if (message && !first) first = name;
    });
    return first;
  }

  /* ---------- program and class stay consistent ---------- */
  function syncPrograms() {
    var cls = val("studentClass"), group = cls ? (/^SSC/.test(cls) ? "SSC" : "Intermediate") : "";
    $$('input[name="program"]', form).forEach(function (r) {
      var mismatch = !!(group && track(r.value) && track(r.value) !== group);
      r.disabled = mismatch;
      if (mismatch) r.checked = false;
    });
    var chosen = val("program"), note = $("#preset");
    note.hidden = !chosen;
    note.textContent = chosen ? "Selected: " + chosen + ". Continue, or pick a different one." : "";
  }

  /* ---------- review ---------- */
  function review() {
    var blocks = [
      [1, "Student", [["Name", val("studentName")], ["Class", val("studentClass")], ["School / College", val("school")]]],
      [2, "Parent / Guardian", [["Name", val("parentName")], ["WhatsApp", phone(val("whatsapp"))], ["Email", val("email")]]],
      [3, "Program", [["Selected", val("program")]]],
      [4, "Preferences", [["Interest", val("interest")], ["Batch timing", val("timing")], ["Goals / concerns", val("goals")]]]
    ];
    var box = $("#review");
    box.textContent = "";
    function el(tag, text) { var e = document.createElement(tag); if (text) e.textContent = text; return e; }
    blocks.forEach(function (b) {
      var section = el("div"), head = el("header"), edit = el("button", "Edit"), list = el("dl");
      section.className = "rev-block";
      edit.type = "button";
      edit.setAttribute("aria-label", "Edit " + b[1]);
      edit.addEventListener("click", function () { returnToReview = true; go(b[0], true); });
      head.append(el("h3", b[1]), edit);
      b[2].forEach(function (row) { list.append(el("dt", row[0]), el("dd", row[1] || "Not provided")); });
      section.append(head, list);
      box.append(section);
    });
  }

  /* ---------- navigation ---------- */
  function view(which) {
    form.hidden = progress.hidden = which !== "form";
    success.hidden = which !== "success";
    failure.hidden = which !== "failure";
  }
  function go(n, backwards, quiet) {
    step = n;
    view("form");
    if (n === 3) syncPrograms();
    if (n === 5) review();
    $$(".rstep", form).forEach(function (s) {
      s.hidden = Number(s.dataset.n) !== n;
      s.classList.toggle("rev", !!backwards);
    });
    $("#stepNo").textContent = n;
    $("#stepName").textContent = NAMES[n - 1];
    $(".bar5").setAttribute("aria-valuenow", n);
    $(".bar5 i").style.width = n * 20 + "%";
    back.hidden = n === 1;
    $(".lbl", next).textContent = n === 5 ? "Submit Registration" : returnToReview ? "Save and review" : "Continue";
    $("#regBody").scrollTop = 0;
    if (!quiet) $('.rstep[data-n="' + n + '"] h2').focus({ preventScroll: true });
  }
  function focusField(name) {
    var el = $$('[name="' + name + '"]', form).filter(function (e) { return !e.disabled; })[0];
    if (el) { el.focus(); el.closest(".field").scrollIntoView({ block: "nearest" }); }
  }

  /* ---------- open and close ---------- */
  function reset() {
    form.reset();
    $$(".err", form).forEach(function (e) { e.textContent = ""; });
    $$(".bad", form).forEach(function (e) { e.classList.remove("bad"); });
    $$("[aria-invalid]", form).forEach(function (e) { e.removeAttribute("aria-invalid"); });
    step = 1; returnToReview = false; done = false; lastSignature = "";
  }
  function open(preset, trigger) {
    clearTimeout(closeTimer);
    dialog.classList.remove("closing");
    opener = trigger;
    if (done) reset();
    var program = preset.program;
    if (!program) {
      var picked = $('.reg-card input[name="program"]:checked');
      if (picked && picked.value !== "Not sure yet" && trigger && trigger.id === "startReg") program = picked.value;
    }
    if (program) {
      var cls = val("studentClass");
      if (track(program) === "SSC") setRadio("studentClass", "SSC Class 10");
      else if (cls === "SSC Class 10") setRadio("studentClass", "");
      $$('input[name="program"]', form).forEach(function (r) { r.disabled = false; });
      setRadio("program", program);
    }
    if (preset.interest) setRadio("interest", preset.interest);
    $("#closedNote").hidden = !!endpoint;
    show();
    if (!sending) { returnToReview = false; go(1, false); }
  }
  function close() {
    if (sending || !dialog.open) return;
    dialog.classList.add("closing");
    closeTimer = setTimeout(function () {
      dialog.classList.remove("closing");
      dialog.close();
    }, 240);
  }
  function show() {
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add("reg-open");
  }
  dialog.addEventListener("close", function () {
    // Some browsers close a dialog on a second Esc even when it is cancelled.
    if (sending) { show(); return; }
    document.documentElement.classList.remove("reg-open");
    if (opener && opener.offsetParent) opener.focus({ preventScroll: true });
  });
  dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  $$("[data-close]", dialog).forEach(function (b) { b.addEventListener("click", close); });

  if (typeof dialog.showModal === "function") {
    document.addEventListener("click", function (e) {
      var link = e.target.closest('a[href="#register"]');
      if (!link) return;
      // Navigation-style links inside the FAQ and footer open the form too.
      e.preventDefault();
      open({ program: link.dataset.program, interest: link.dataset.interest }, link);
    });
  }
  $$('.reg-card input[name="program"]').forEach(function (r) {
    r.addEventListener("change", function () {
      $("#selected").textContent = r.value;
      $$(".program").forEach(function (card) {
        card.classList.toggle("chosen", $("[data-program]", card).dataset.program === r.value);
      });
      if (r.value === "Not sure yet") setRadio("program", HELP);
    });
  });

  /* ---------- live correction ---------- */
  form.addEventListener("input", function (e) {
    var name = e.target.name;
    if (name === "program") syncPrograms();
    var box = e.target.closest(".field");
    if (box && box.classList.contains("bad") && rules[step][name]) showError(name, rules[step][name](val(name)));
  });
  form.addEventListener("change", function (e) {
    if (e.target.name === "studentClass") syncPrograms();
  });

  back.addEventListener("click", function () { go(step - 1, true); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var bad = validate(step);
    if (bad) { focusField(bad); return; }
    if (step < 5) {
      var target = returnToReview ? 5 : step + 1;
      // A class change can invalidate the program chosen earlier.
      if (step === 1) { syncPrograms(); if (target === 5 && !val("program")) target = 3; }
      if (target === 5) returnToReview = false;
      go(target);
      return;
    }
    for (var n = 1; n <= 4; n++) {
      var name = validate(n);
      if (name) { returnToReview = true; go(n, true); focusField(name); return; }
    }
    send();
  });

  /* ---------- submission ---------- */
  function payload() {
    var data = {
      studentName: val("studentName"), studentClass: val("studentClass"), school: val("school"),
      parentName: val("parentName"), whatsapp: phone(val("whatsapp")), email: val("email"),
      program: val("program"), interest: val("interest"), timing: val("timing"),
      goals: val("goals"), consent: val("consent"), website: val("website")
    };
    var signature = JSON.stringify(data);
    // Same details keep the same ID, so a retry can never create a second row.
    if (signature !== lastSignature) {
      lastSignature = signature;
      submissionId = "MR-" + Date.now().toString(36).toUpperCase() + "-" +
        Math.random().toString(36).slice(2, 8).toUpperCase();
    }
    data.submissionId = submissionId;
    return data;
  }
  function busy(on) {
    sending = on;
    next.disabled = back.disabled = on;
    $$("[data-close], .rev-block button", dialog).forEach(function (b) { b.disabled = on; });
    next.classList.toggle("busy", on);
    form.setAttribute("aria-busy", String(on));
    $(".lbl", next).textContent = on ? "Submitting…" : "Submit Registration";
  }
  function fail(message) {
    $("#failText").textContent = message;
    view("failure");
    show();
    $("h2", failure).focus();
  }
  function send() {
    if (!endpoint) { fail("Online registration is not open yet, so nothing has been sent."); return; }
    var data = payload(), controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, TIMEOUT);
    busy(true);
    // text/plain keeps this a "simple" request: Apps Script cannot answer a CORS preflight.
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
      redirect: "follow",
      signal: controller.signal
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (reply) {
      busy(false);
      if (reply && reply.ok === true && reply.id === data.submissionId) {
        done = true;
        $("#successText").textContent = "Thank you, " + data.parentName + ". We have received " + data.studentName +
          "’s registration and will contact you on " + data.whatsapp + ".";
        $("#ref").textContent = data.submissionId;
        view("success");
        show();
        $("h2", success).focus();
      } else {
        fail(reply && reply.error ? reply.error : "The server did not confirm that your details were saved.");
      }
    }).catch(function () {
      busy(false);
      fail(navigator.onLine === false
        ? "You appear to be offline. Please reconnect and try again."
        : "We did not get a confirmation from our server. Trying again is safe and will not create a duplicate.");
    }).then(function () { clearTimeout(timer); });
  }
  $("#retry").addEventListener("click", function () { go(5, false, true); next.click(); });
  $("#toReview").addEventListener("click", function () { go(5, true); });
  window.addEventListener("beforeunload", function (e) { if (sending) { e.preventDefault(); e.returnValue = ""; } });
})();
