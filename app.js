(() => {
  const CO2_PER_KG = 2.5;
  const KG_PER_MEAL = 0.45;

  const FOOD_BANKS = [
    { name: "Metro Harvest Hub", distKm: 4.2, accepts: ["Produce", "Dairy", "Prepared"] },
    { name: "Community Table Pantry", distKm: 6.8, accepts: ["Bakery", "Produce"] },
    { name: "Eastside Family Kitchen", distKm: 9.1, accepts: ["Prepared", "Bakery", "Dairy"] },
  ];

  let pallets = [
    { id: "PL-401", name: "Organic Strawberries (24 trays)", cat: "Produce", kg: 210, value: 1480, nominalDays: 3.0, tempC: 11.5, excursionHrs: 7.0, sellRate: 48, routedAs: null },
    { id: "PL-402", name: "Greek Yogurt Tubs (48 cases)", cat: "Dairy", kg: 340, value: 2120, nominalDays: 5.5, tempC: 9.0, excursionHrs: 5.0, sellRate: 62, routedAs: null },
    { id: "PL-403", name: "Artisan Sourdough Loaves", cat: "Bakery", kg: 115, value: 690, nominalDays: 1.5, tempC: 18.0, excursionHrs: 2.0, sellRate: 45, routedAs: null },
    { id: "PL-404", name: "Fresh Salad Kits (Prep Deli)", cat: "Prepared", kg: 165, value: 1320, nominalDays: 2.2, tempC: 12.0, excursionHrs: 6.0, sellRate: 50, routedAs: null },
    { id: "PL-405", name: "Whole Milk Gallons (Batch B)", cat: "Dairy", kg: 420, value: 1260, nominalDays: 8.0, tempC: 4.0, excursionHrs: 0.0, sellRate: 95, routedAs: null },
    { id: "PL-406", name: "Heirloom Cherry Tomatoes", cat: "Produce", kg: 140, value: 840, nominalDays: 4.0, tempC: 8.5, excursionHrs: 4.0, sellRate: 40, routedAs: null },
  ];

  let activeFilter = "all";
  let selectedId = "PL-401";

  function analyzePallet(p) {
    // Q10 spoilage multiplier above 4°C baseline
    const q10 = p.tempC > 4 ? Math.pow(2, (p.tempC - 4) / 10) : 1.0;
    const extraHoursLost = Math.max(0, p.excursionHrs * (q10 - 1));
    const adjustedDays = Math.max(0.1, Number((p.nominalDays - extraHoursLost / 24).toFixed(2)));
    const projectedSoldKg = Math.min(p.kg, Math.round(p.sellRate * adjustedDays));
    const unsoldKg = Math.max(0, p.kg - projectedSoldKg);

    let action = "hold";
    let label = "Normal Cold Hold";
    let recoveryRate = 1.0;
    let markdownPct = 0;

    if (adjustedDays <= 1.4 && unsoldKg > 20) {
      action = "donate";
      label = "Donate Now";
      recoveryRate = 0.25; // tax deduction / disposal cost avoided estimate
    } else if (unsoldKg >= p.kg * 0.18 || adjustedDays <= 3.0) {
      action = "markdown";
      label = "Dynamic Markdown";
      markdownPct = adjustedDays <= 2.0 ? 45 : 30;
      recoveryRate = (100 - markdownPct) / 100;
    }

    const bank = FOOD_BANKS.find((b) => b.accepts.includes(p.cat)) || FOOD_BANKS[0];
    const recoveredUsd = Math.round(p.value * recoveryRate);
    const co2Saved = Math.round(unsoldKg * CO2_PER_KG);
    const meals = Math.round(unsoldKg / KG_PER_MEAL);

    return { q10, adjustedDays, projectedSoldKg, unsoldKg, action, label, markdownPct, recoveredUsd, co2Saved, meals, bank };
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2300);
  }

  function renderAll() {
    let atRiskKg = 0;
    let savedKg = 0;
    let co2Kg = 0;
    let moneySaved = 0;

    pallets.forEach((p) => {
      const a = analyzePallet(p);
      if (a.action !== "hold") atRiskKg += a.unsoldKg;
      if (p.routedAs) {
        savedKg += a.unsoldKg;
        co2Kg += a.co2Saved;
        const actualRecovery =
          p.routedAs === "donated"
            ? Math.round(p.value * 0.25)
            : Math.round(p.value * ((100 - (a.markdownPct || 35)) / 100));
        moneySaved += actualRecovery;
      }
    });

    document.getElementById("kpiKg").textContent = `${atRiskKg} kg`;
    document.getElementById("kpiSavedKg").textContent = `${savedKg} kg`;
    document.getElementById("kpiCo2").textContent = `${co2Kg} kg`;
    document.getElementById("kpiMoney").textContent = `$${moneySaved.toLocaleString()}`;

    const filtered = pallets.filter((p) => activeFilter === "all" || analyzePallet(p).action === activeFilter);
    const list = document.getElementById("palletList");
    list.innerHTML = filtered
      .map((p) => {
        const a = analyzePallet(p);
        return `
          <div class="pallet-item ${a.action} ${p.id === selectedId ? "selected" : ""} ${p.routedAs ? "routed" : ""}" data-id="${p.id}">
            <div class="pallet-top">
              <strong>${p.name}</strong>
              <span class="pill ${p.routedAs ? "done" : a.action}">${p.routedAs ? `✓ ${p.routedAs.toUpperCase()}` : a.label.toUpperCase()}</span>
            </div>
            <div class="pallet-meta">
              <span>${p.id} · ${p.cat}</span>
              <span>${p.kg} kg</span>
              <span>${a.adjustedDays}d left</span>
              <span>${a.unsoldKg} kg surplus</span>
            </div>
          </div>
        `;
      })
      .join("") || `<div class="empty">No pallets match this filter.</div>`;

    list.querySelectorAll(".pallet-item").forEach((el) => {
      el.addEventListener("click", () => { selectedId = el.dataset.id; renderAll(); });
    });

    renderDetail();
  }

  function renderDetail() {
    const p = pallets.find((x) => x.id === selectedId);
    const box = document.getElementById("palletDetail");
    if (!p) {
      box.innerHTML = `<div class="empty">Select a pallet to inspect.</div>`;
      return;
    }
    const a = analyzePallet(p);

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:start; gap:10px; flex-wrap:wrap;">
        <div>
          <span class="pill ${p.routedAs ? "done" : a.action}">${p.routedAs ? `✓ ${p.routedAs.toUpperCase()}` : a.label.toUpperCase()}</span>
          <h2 style="margin-top:6px;">${p.name} <span class="muted">(${p.id})</span></h2>
          <p class="muted">${p.cat} · Cold excursion: ${p.tempC}°C for ${p.excursionHrs}h (Q<sub>10</sub> decay ×${a.q10.toFixed(2)})</p>
        </div>
        <div class="muted" style="text-align:right;">
          Retail Value: <strong>$${p.value.toLocaleString()}</strong><br/>
          Est. Recovery: <strong style="color:var(--green);">$${a.recoveredUsd.toLocaleString()}</strong>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-box"><span>Adjusted Shelf Life</span><strong>${a.adjustedDays} d</strong></div>
        <div class="stat-box"><span>Projected Unsold</span><strong style="color:var(--coral);">${a.unsoldKg} kg</strong></div>
        <div class="stat-box"><span>CO₂e If Rescued</span><strong style="color:var(--green);">${a.co2Saved} kg</strong></div>
        <div class="stat-box"><span>Meals Equivalent</span><strong>${a.meals}</strong></div>
      </div>

      <h3 style="font-size:14px; margin-top:10px;">Automated Markdown &amp; Rescue Ladder</h3>
      <div class="ladder">
        <div class="step-card">
          <strong>Day 0 (Now): −25%</strong>
          Start clearance markdown to accelerate sell-through before spoilage accelerates.
        </div>
        <div class="step-card">
          <strong>24h Left: −50%</strong>
          Aggressive shelf-edge &amp; app bundle pricing; flag local food bank for standby pickup.
        </div>
        <div class="step-card">
          <strong>Final 12h: Donate</strong>
          Dispatch <strong>${a.unsoldKg} kg</strong> (${a.meals} meals) to <strong>${a.bank.name}</strong> (${a.bank.distKm} km).
        </div>
      </div>

      <div class="btn-row">
        <button type="button" class="btn-primary" id="applyMarkdownBtn">Apply −${a.markdownPct || 35}% Dynamic Markdown</button>
        <button type="button" class="btn-danger" id="dispatchBankBtn">Dispatch to ${a.bank.name}</button>
      </div>
    `;

    document.getElementById("applyMarkdownBtn").addEventListener("click", () => {
      p.routedAs = "markdown";
      renderAll();
      toast(`Simulated −${a.markdownPct || 35}% markdown on ${p.id} (est. ${a.unsoldKg} kg routed).`);
    });
    document.getElementById("dispatchBankBtn").addEventListener("click", () => {
      p.routedAs = "donated";
      renderAll();
      toast(`Simulated dispatch: est. ${a.unsoldKg} kg (${a.meals} meals) queued for ${a.bank.name}.`);
    });
  }

  // Tabs
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".panel-view").forEach((p) => { p.classList.remove("active"); p.hidden = true; });
      tab.classList.add("active");
      const target = document.getElementById(`panel-${tab.dataset.tab}`);
      target.hidden = false;
      target.classList.add("active");
    });
  });

  // Filters
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderAll();
    });
  });

  // Export CSV Manifest
  document.getElementById("exportManifestBtn").addEventListener("click", () => {
    const lines = ["pallet_id,product,category,surplus_kg,adjusted_days_left,recommended_action,co2e_avoided_kg,meals_equiv,food_bank"];
    pallets.forEach((p) => {
      const a = analyzePallet(p);
      lines.push(`${p.id},"${p.name}",${p.cat},${a.unsoldKg},${a.adjustedDays},${p.routedAs || a.action},${a.co2Saved},${a.meals},"${a.bank.name}"`);
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "palletpulse_rescue_manifest.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast("Exported palletpulse_rescue_manifest.csv!");
  });

  // Custom Pallet Form
  document.getElementById("palletForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = `PL-${401 + pallets.length}`;
    const p = {
      id,
      name: document.getElementById("pName").value.trim(),
      cat: document.getElementById("pCat").value,
      kg: Number(document.getElementById("pKg").value),
      value: Number(document.getElementById("pVal").value),
      nominalDays: Number(document.getElementById("pDays").value),
      tempC: Number(document.getElementById("pTemp").value),
      excursionHrs: Number(document.getElementById("pHours").value),
      sellRate: Number(document.getElementById("pVel").value),
      routedAs: null,
    };
    pallets.unshift(p);
    selectedId = p.id;
    activeFilter = "all";
    document.querySelector('[data-tab="board"]').click();
    renderAll();
    toast(`Analyzed ${id} with Q10 spoilage math & routed!`);
  });

  renderAll();
})();
