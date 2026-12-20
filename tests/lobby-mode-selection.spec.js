const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");

test("shows only the four approved competitive modes and submits the selected mode", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = {
      WebApp: {
        initData: "vortex_standalone",
        initDataUnsafe: { user: { id: 17 } }
      }
    };
  });

  let joinedMode = null;
  let joined = false;
  await page.route("https://api.test/api/v1/matches/queue", async route => {
    const body = route.request().postDataJSON();
    joinedMode = body.mode;
    joined = true;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/matches", async route => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(joined
        ? { queue: { players: 1, required: 4, found_players: [{ user_id: 17, nickname: "TestPlayer" }] }, lobbies: [] }
        : { lobbies: [] })
    });
  });
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: null })
  }));
  await page.route("https://api.test/api/v1/players/17", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      player: { user_id: 17, nickname: "TestPlayer", bs_id: "1234567", avatar_url: null, is_admin: false, clan: { tag: "VX", name: "Vortex" } },
      ratings: [
        { mode: "1v1", elo: 1400, rank: { level: 7, name: "Ветеран" } },
        { mode: "4v4", elo: 1200, rank: { level: 5, name: "Боец" } },
        { mode: "5v5", elo: 1250, rank: { level: 5, name: "Боец" } },
        { mode: "melee2v2", elo: 1100, rank: { level: 4, name: "Рекрут" } },
        { mode: "melee1v1", elo: 900, rank: { level: 3, name: "Архив" } }
      ],
      stats: { games: 12, wins: 8, losses: 4, win_rate: 67 },
      cosmetics: {}
    })
  }));

  const standaloneAuthSource = readFileSync("standalone-auth.js", "utf8");
  expect(standaloneAuthSource).toContain('initData: "vortex_standalone"');

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  const modes = page.locator("#view-lobby [data-vortex-mode]");
  await expect(modes).toHaveCount(4);
  await expect(page.locator("#view-lobby .vmc-screen")).toBeVisible();
  await expect(page.locator("#view-lobby .vmc-row")).toHaveCount(4);
  await expect(page.locator("#view-lobby .vmc-row img, #view-lobby .vmc-art")).toHaveCount(0);
  await expect(page.locator("#view-lobby .vmc-row").first()).toContainText("Компакт");
  await expect(page.locator("#view-lobby .vmc-row").nth(1)).toContainText("Бомба");
  await expect(page.locator("#view-lobby .vmc-row").nth(3)).toContainText("Резня");
  await expect(page.locator("#view-lobby .vmc-footer")).toContainText("Рейтинг ELO");
  await expect(page.locator('#view-lobby [data-vortex-mode="melee1v1"]')).toHaveCount(0);

  await page.locator('#view-lobby [data-vortex-mode="melee2v2"]').click();

  await expect.poll(() => joinedMode).toBe("melee2v2");
  await expect(page.locator("#vl-status")).toHaveText("ПОИСК ИГРОКОВ");
  await expect(page.locator("#vl-count")).toHaveText("1 / 4");
  await expect(page.locator("#vl-ct-players")).toContainText("TestPlayer");
  await expect(page.locator(".vl-ct header b")).toHaveText("ИГРОКИ");
  await expect(page.locator(".vl-t")).toBeHidden();

  const reportFile = page.locator("#vl-report-file");
  await expect(reportFile).toHaveAttribute("accept", "image/png,image/jpeg,image/webp");
  await expect(reportFile).toHaveAttribute("multiple", "");
  await expect(page.locator("#vl-kills, #vl-deaths, #vl-score-ct, #vl-score-t")).toHaveCount(0);

  await page.locator('#vl-ct-players [data-vortex-player-id="17"]').click();
  await expect(page.locator(".vl-profile-modal")).toBeVisible();
  await expect(page.locator(".vl-profile-modal-identity")).toContainText("TestPlayer");
  await expect(page.locator(".vl-profile-modal-level")).toContainText("УР. 7");
  await expect(page.locator(".vl-profile-modal-metric").first()).toContainText("1400");
  await expect(page.locator(".vl-profile-modal-clan")).toContainText("[VX] Vortex");
  await expect(page.locator(".vl-profile-modal-rating")).toHaveCount(4);
  await expect(page.locator(".vl-profile-modal-ratings")).not.toContainText("РЕЗНЯ 1×1");
  await page.locator(".vl-profile-modal-close").click();
  await expect(page.locator(".vl-profile-modal")).toHaveCount(0);
});


test("does not poll match report status on every three-second lobby refresh", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = {
      WebApp: {
        initData: "vortex_standalone",
        initDataUnsafe: { user: { id: 17 } }
      }
    };
  });

  let joined = false;
  let reportStatusCalls = 0;
  const offer = {
    match_id: 42,
    mode: "4v4",
    match_status: "pending",
    can_accept: false,
    room: { password: "VX42" },
    players: [
      { user_id: 17, nickname: "TestPlayer", team: 1, status: "accepted" },
      { user_id: 18, nickname: "Opponent", team: 2, status: "accepted" }
    ]
  };

  await page.route("https://api.test/api/v1/matches/queue", async route => {
    joined = true;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(joined ? { queue: { players: 1, required: 8, found_players: [] }, lobbies: [] } : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: joined ? offer : null })
  }));
  await page.route("https://api.test/api/v1/matches/42/reports/status", async route => {
    reportStatusCalls += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ already_sent: false, is_captain: true, can_submit: true })
    });
  });

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  await page.locator('#view-lobby [data-vortex-mode="4v4"]').click();

  await expect.poll(() => reportStatusCalls).toBe(1);
  await expect(page.locator(".vl-ct header b")).toHaveText("КТ");
  await expect(page.locator(".vl-t")).toBeVisible();
  await page.waitForTimeout(3400);
  expect(reportStatusCalls).toBe(1);
});


test("returns to mode selection when the matchmaking queue ends", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = {
      WebApp: {
        initData: "vortex_standalone",
        initDataUnsafe: { user: { id: 17 } }
      }
    };
  });

  let queueActive = true;
  await page.route("https://api.test/api/v1/matches/queue", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true })
  }));
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(queueActive
      ? { queue: { players: 1, required: 2, found_players: [{ user_id: 17, nickname: "TestPlayer" }] }, lobbies: [] }
      : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: null })
  }));

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  await page.locator('#view-lobby [data-vortex-mode="1v1"]').click();

  await expect(page.locator("#vl-status")).toHaveText("ПОИСК ИГРОКОВ");

  queueActive = false;
  await expect(page.locator("#vl-status")).toHaveText("ПОИСК ЗАВЕРШЁН", { timeout: 5000 });
  const back = page.locator("[data-vl-cancel]");
  await expect(back).toBeEnabled();
  await back.click();
  await expect(page.locator('#view-lobby [data-vortex-mode="1v1"]')).toBeVisible();

});


test("only the active captain can ban a map in the FACEIT lobby", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = {
      WebApp: {
        initData: "vortex_standalone",
        initDataUnsafe: { user: { id: 17 } }
      }
    };
  });

  let joined = false;
  let banPayload = null;
  let vetoState = {
    match_id: 42,
    mode: "4v4",
    status: "banning",
    current_team: 1,
    is_my_turn: true,
    seconds_left: 20,
    bans: [],
    maps: [
      { index: 0, name: "Mirage", banned: false },
      { index: 1, name: "Train", banned: false }
    ]
  };

  await page.route("https://api.test/api/v1/matches/queue", route => {
    joined = true;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(joined ? { queue: { players: 1, required: 8, found_players: [] }, lobbies: [] } : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      offer: joined ? {
        match_id: 42,
        mode: "4v4",
        match_status: "pending",
        players: [
          { user_id: 17, nickname: "Captain", team: 1, status: "accepted" },
          { user_id: 18, nickname: "Player", team: 2, status: "accepted" }
        ]
      } : null
    })
  }));
  await page.route("https://api.test/api/v1/matches/42/veto", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(vetoState)
  }));
  await page.route("https://api.test/api/v1/matches/42/veto/ban", async route => {
    banPayload = route.request().postDataJSON();
    vetoState = {
      ...vetoState,
      current_team: 2,
      is_my_turn: false,
      seconds_left: 20,
      bans: [{ ban_order: 1, team: 1, map_name: "Mirage", banned_by: 17 }],
      maps: [
        { index: 0, name: "Mirage", banned: true, banned_by_team: 1 },
        { index: 1, name: "Train", banned: false }
      ]
    };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, status: "banning" }) });
  });

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  await page.locator('#view-lobby [data-vortex-mode="4v4"]').click();

  await expect(page.locator("#vl-veto-card")).toBeVisible();
  await expect(page.locator("#vl-veto-status")).toHaveText("ВАШ ХОД");
  await page.locator('[data-veto-map-index="0"]').click();
  await expect.poll(() => banPayload).toEqual({ map_index: 0, expected_ban_order: 1 });
  await expect(page.locator("#vl-veto-status")).toHaveText("ХОД Т");
  await expect(page.locator('[data-veto-map-index="0"]')).toBeDisabled();
  await expect(page.locator('[data-veto-map-index="1"]')).toBeDisabled();
});


test("submits both match screenshots and keeps the receipt visible", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = {
      WebApp: {
        initData: "vortex_standalone",
        initDataUnsafe: { user: { id: 17 } }
      }
    };
  });

  let joined = false;
  let reportSent = false;
  let uploadBody = "";
  await page.route("https://api.test/api/v1/matches/queue", route => {
    joined = true;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(reportSent ? { lobbies: [] } : joined
      ? { queue: { players: 2, required: 2, found_players: [] }, lobbies: [] }
      : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: joined && !reportSent ? {
      match_id: 42,
      mode: "1v1",
      match_status: "pending",
      players: [
        { user_id: 17, nickname: "TestPlayer", team: 1, status: "accepted" },
        { user_id: 18, nickname: "Opponent", team: 2, status: "accepted" }
      ]
    } : null })
  }));
  await page.route("https://api.test/api/v1/matches/42/reports/status", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ already_sent: false, is_captain: true, can_submit: true })
  }));
  await page.route("https://api.test/api/v1/matches/42/reports/ai", async route => {
    uploadBody = route.request().postDataBuffer().toString("latin1");
    reportSent = true;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ screenshots_received: 2, screenshots_analyzed: 2, manual_review_required: true })
    });
  });

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  await page.locator('#view-lobby [data-vortex-mode="1v1"]').click();

  await expect(page.locator("#vl-report-card")).toBeVisible();

  await page.locator("#vl-report-file").setInputFiles([
    { name: "score-1.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3]) },
    { name: "score-2.png", mimeType: "image/png", buffer: Buffer.from([4, 5, 6]) }
  ]);

  await expect(page.locator("#vl-report-title")).toHaveText("ОТЧЁТ ПРИНЯТ");
  await expect(page.locator("#vl-report-card")).toBeVisible();
  await expect(page.locator("#vl-report-copy")).toContainText("Ожидает проверки администратора");
  await expect(page.locator("#vl-report-button")).toBeDisabled();
  expect(uploadBody).toContain('name="screenshot_count"');
  expect(uploadBody).toContain('name="image"; filename="score-1.png"');
  expect(uploadBody).toContain('name="image"; filename="score-2.png"');
});


test("restores an active queue after reopening the Mini App", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "vortex_standalone", initDataUnsafe: { user: { id: 17 } } } };
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      queue: {
        mode: "4v4",
        players: 3,
        required: 8,
        found_players: [{ user_id: 17, nickname: "TestPlayer" }]
      },
      lobbies: []
    })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: null })
  }));

  await page.addScriptTag({ path: "vortex-match-flow.js" });
  await expect(page.locator("#vl-status")).toHaveText("ПОИСК ИГРОКОВ");
  await expect(page.locator("#vl-count")).toHaveText("3 / 8");
  await expect(page.locator(".vl-t")).toBeHidden();
  await expect(page.locator("#vortex-mode-selection")).toBeHidden();
});

test("restores a 1x1 match without showing a Map Veto panel", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "vortex_standalone", initDataUnsafe: { user: { id: 17 } } } };
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      offer: {
        match_id: 43,
        mode: "1v1",
        match_status: "pending",
        room: { password: "4321", map: "Compact" },
        players: [
          { user_id: 17, nickname: "TestPlayer", team: 1, status: "accepted" },
          { user_id: 18, nickname: "Opponent", team: 2, status: "accepted" }
        ]
      }
    })
  }));
  await page.route("https://api.test/api/v1/matches/43/reports/status", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ already_sent: false, is_captain: true, can_submit: true })
  }));

  await page.addScriptTag({ path: "vortex-match-flow.js" });
  await expect(page.locator("#vl-room-card")).toBeVisible();
  await expect(page.locator("#vl-room-password")).toHaveText("4321");
  await expect(page.locator("#vl-veto-card")).toBeHidden();
  await expect(page.locator("#vl-status")).toHaveText("МАТЧ ПОДТВЕРЖДЁН");
});


test("restores captain Map Veto after reopening an accepted team match", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "vortex_standalone", initDataUnsafe: { user: { id: 17 } } } };
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      offer: {
        match_id: 44,
        mode: "4v4",
        match_status: "pending",
        players: [
          { user_id: 17, nickname: "Captain", team: 1, status: "accepted" },
          { user_id: 18, nickname: "Player", team: 2, status: "accepted" }
        ]
      }
    })
  }));
  await page.route("https://api.test/api/v1/matches/44/veto", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      match_id: 44,
      mode: "4v4",
      status: "banning",
      current_team: 1,
      is_my_turn: true,
      seconds_left: 17,
      bans: [],
      maps: [{ index: 0, name: "Mirage", banned: false }]
    })
  }));
  await page.route("https://api.test/api/v1/matches/44/reports/status", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ already_sent: false, is_captain: true, can_submit: true })
  }));

  await page.addScriptTag({ path: "vortex-match-flow.js" });
  await expect(page.locator("#vl-veto-card")).toBeVisible();
  await expect(page.locator("#vl-veto-status")).toHaveText("ВАШ ХОД");
  await expect(page.locator('[data-veto-map-index="0"]')).toBeEnabled();
});


test("shows the selected map and room password after the final captain ban", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "vortex_standalone", initDataUnsafe: { user: { id: 17 } } } };
  });
  let joined = false;
  let finalized = false;
  let vetoState = {
    match_id: 45,
    mode: "4v4",
    status: "banning",
    current_team: 1,
    is_my_turn: true,
    seconds_left: 12,
    bans: [{ ban_order: 1, team: 2, map_name: "Mirage", banned_by: 18 }],
    maps: [
      { index: 0, name: "Mirage", banned: true, banned_by_team: 2 },
      { index: 1, name: "Train", banned: false }
    ]
  };
  await page.route("https://api.test/api/v1/matches/queue", route => {
    joined = true;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(joined ? { queue: { players: 1, required: 8, found_players: [] }, lobbies: [] } : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      offer: joined ? {
        match_id: 45,
        mode: "4v4",
        match_status: "pending",
        room: finalized ? { password: "VX45", map: "Train" } : null,
        players: [
          { user_id: 17, nickname: "Captain", team: 1, status: "accepted" },
          { user_id: 18, nickname: "Player", team: 2, status: "accepted" }
        ]
      } : null
    })
  }));
  await page.route("https://api.test/api/v1/matches/45/veto", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(vetoState)
  }));
  await page.route("https://api.test/api/v1/matches/45/veto/ban", async route => {
    finalized = true;
    vetoState = {
      match_id: 45,
      mode: "4v4",
      status: "finished",
      current_team: null,
      is_my_turn: false,
      selected_map: "Train",
      seconds_left: null,
      bans: [
        { ban_order: 1, team: 2, map_name: "Mirage", banned_by: 18 },
        { ban_order: 2, team: 1, map_name: "Dust 2", banned_by: 17 }
      ],
      maps: [
        { index: 0, name: "Mirage", banned: true, banned_by_team: 2 },
        { index: 1, name: "Train", banned: false }
      ]
    };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, status: "finished" }) });
  });

  await page.addScriptTag({ path: "vortex-match-flow.js" });

  await page.locator('#view-lobby [data-vortex-mode="4v4"]').click();

  await expect(page.locator("#vl-veto-status")).toHaveText("ВАШ ХОД");
  await page.locator('[data-veto-map-index="1"]').click();
  await expect(page.locator("#vl-veto-status")).toHaveText("КАРТА ВЫБРАНА");
  await expect(page.locator("#vl-veto-copy")).toHaveText("Train");
  await expect(page.locator("#vl-room-card")).toBeVisible();
  await expect(page.locator("#vl-room-password")).toHaveText("VX45");
});


test("starts the selected queue with the standalone web-session shim", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  await page.setContent('<main id="view-lobby"></main>');
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "vortex_standalone", initDataUnsafe: { user: { id: 17 } } } };
  });

  let joinedMode = null;
  let joined = false;
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(joined
      ? { queue: { mode: "1v1", players: 1, required: 2, found_players: [] }, lobbies: [] }
      : { lobbies: [] })
  }));
  await page.route("https://api.test/api/v1/matches/queue", async route => {
    joinedMode = route.request().postDataJSON().mode;
    joined = true;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ offer: null })
  }));

  await page.addScriptTag({ path: "vortex-match-flow.js" });
  await page.locator('#view-lobby [data-vortex-mode="1v1"]').click();
  await expect.poll(() => joinedMode).toBe("1v1");
  await expect(page.locator("#vl-status")).toHaveText("ПОИСК ИГРОКОВ");
});
