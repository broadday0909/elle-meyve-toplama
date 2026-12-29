using UnityEngine;
using UnityEngine.UI;

namespace OneMillionFruit
{
    /// <summary>
    /// Sleek SHRED A BILLION-inspired modern translucent UI generated cleanly at runtime:
    /// - Full-screen Main Menu (OYNA + AYARLAR)
    /// - Playing HUD (Gold, Load, Zone, Stage, 1M bar, Adaptive 3-Sector Minimap, Action Pad)
    /// - Geliştirme Kulübesi Workshop Modal (ONLY place for upgrades!)
    /// - Settings & Pause Modals
    /// STRICTLY ZERO "toplandı" toast/banner anywhere!
    /// </summary>
    public class GameUI : MonoBehaviour
    {
        public GameManager gm;
        [HideInInspector] public bool settingsReturnToPause;

        private Canvas canvas;
        private Font uiFont;
        private GameObject menuPanel, hudPanel, workshopPanel, pausePanel, settingsPanel;
        private Text goldTxt, loadTxt, zoneTxt, stageTxt, millionTxt, oneHitTxt, vehBtnTxt, menuProgTxt;
        private Image millionFill;
        private RawImage minimapImg;
        private Texture2D minimapTex;
        private Color32[] mmPixels;
        private const int MM_SIZE = 128;
        private float hudTimer;
        private bool showSkillsTab;
        private Transform wsListRoot;
        private Text wsHeaderGold;

        private void Awake()
        {
            uiFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (uiFont == null) uiFont = Font.CreateDynamicFontFromOSFont("Arial", 16);
            BuildCanvas();
            BuildMainMenu();
            BuildHUD();
            BuildWorkshopModal();
            BuildPauseModal();
            BuildSettingsModal();
            SetPhase(GamePhase.Start);
        }

        private void BuildCanvas()
        {
            var go = new GameObject("OMF_Canvas", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            go.transform.SetParent(transform, false);
            canvas = go.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var sc = go.GetComponent<CanvasScaler>();
            sc.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            sc.referenceResolution = new Vector2(1280, 720);
            sc.matchWidthOrHeight = 0.5f;
        }

        private GameObject MakePanel(Transform parent, string name, Color bg, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax)
        {
            var go = new GameObject(name, typeof(RectTransform), typeof(Image));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = aMin; rt.anchorMax = aMax; rt.offsetMin = oMin; rt.offsetMax = oMax;
            go.GetComponent<Image>().color = bg;
            return go;
        }

        private Text MakeText(Transform parent, string txt, int size, Color col, TextAnchor align, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, FontStyle style = FontStyle.Bold)
        {
            var go = new GameObject("Txt", typeof(RectTransform), typeof(Text));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = aMin; rt.anchorMax = aMax; rt.offsetMin = oMin; rt.offsetMax = oMax;
            var t = go.GetComponent<Text>();
            t.font = uiFont; t.text = txt; t.fontSize = size; t.color = col; t.alignment = align; t.fontStyle = style;
            return t;
        }

        private Button MakeButton(Transform parent, string label, Color bg, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, UnityEngine.Events.UnityAction onClick)
        {
            var go = new GameObject("Btn_" + label, typeof(RectTransform), typeof(Image), typeof(Button));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = aMin; rt.anchorMax = aMax; rt.offsetMin = oMin; rt.offsetMax = oMax;
            go.GetComponent<Image>().color = bg;
            var btn = go.GetComponent<Button>();
            btn.onClick.AddListener(onClick);
            MakeText(go.transform, label, 18, Color.white, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            return btn;
        }

        private void BuildMainMenu()
        {
            menuPanel = MakePanel(canvas.transform, "MainMenu", new Color(0.06f, 0.04f, 0.02f, 0.42f), Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            MakeText(menuPanel.transform, "UNITY 6 URP • GERÇEK 3B AÇIK DÜNYA", 13, new Color(1f, 0.85f, 0.56f), TextAnchor.MiddleLeft,
                new Vector2(0.06f, 0.72f), new Vector2(0.45f, 0.77f), Vector2.zero, Vector2.zero);
            MakeText(menuPanel.transform, "ONE\nMILLION\nFRUIT", 68, Color.white, TextAnchor.UpperLeft,
                new Vector2(0.06f, 0.34f), new Vector2(0.48f, 0.72f), Vector2.zero, Vector2.zero);
            MakeButton(menuPanel.transform, "▶  OYNA", new Color(0.86f, 0.54f, 0.16f, 0.96f),
                new Vector2(0.06f, 0.24f), new Vector2(0.28f, 0.33f), Vector2.zero, Vector2.zero, () => gm.StartGame());
            MakeButton(menuPanel.transform, "⚙  AYARLAR", new Color(0.12f, 0.11f, 0.10f, 0.88f),
                new Vector2(0.06f, 0.13f), new Vector2(0.28f, 0.21f), Vector2.zero, Vector2.zero, () => { settingsReturnToPause = false; gm.OpenSettings(); });
            menuProgTxt = MakeText(menuPanel.transform, "0 / 1.000.000 Meyve", 15, new Color(0.95f, 0.92f, 0.86f), TextAnchor.LowerLeft,
                new Vector2(0.06f, 0.04f), new Vector2(0.40f, 0.09f), Vector2.zero, Vector2.zero, FontStyle.Normal);
            MakeText(menuPanel.transform, "v12.0 Unity 6 URP", 14, new Color(1f, 0.88f, 0.65f, 0.85f), TextAnchor.LowerRight,
                new Vector2(0.76f, 0.04f), new Vector2(0.96f, 0.09f), Vector2.zero, Vector2.zero);
        }

        private void BuildHUD()
        {
            hudPanel = new GameObject("HUD", typeof(RectTransform));
            hudPanel.transform.SetParent(canvas.transform, false);
            var hrt = hudPanel.GetComponent<RectTransform>();
            hrt.anchorMin = Vector2.zero; hrt.anchorMax = Vector2.one; hrt.offsetMin = Vector2.zero; hrt.offsetMax = Vector2.zero;

            var topLeft = MakePanel(hudPanel.transform, "TopStats", new Color(0.08f, 0.07f, 0.06f, 0.68f),
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(18, -94), new Vector2(360, -16));
            goldTxt = MakeText(topLeft.transform, "0", 17, new Color(1f, 0.83f, 0.34f), TextAnchor.MiddleLeft,
                new Vector2(0.04f, 0.52f), new Vector2(0.32f, 0.94f), Vector2.zero, Vector2.zero);
            loadTxt = MakeText(topLeft.transform, "0 / 60", 16, Color.white, TextAnchor.MiddleLeft,
                new Vector2(0.33f, 0.52f), new Vector2(0.64f, 0.94f), Vector2.zero, Vector2.zero);
            zoneTxt = MakeText(topLeft.transform, "Köy Meydanı", 14, new Color(0.84f, 0.95f, 0.78f), TextAnchor.MiddleRight,
                new Vector2(0.62f, 0.52f), new Vector2(0.96f, 0.94f), Vector2.zero, Vector2.zero);
            stageTxt = MakeText(topLeft.transform, "Aşama 1: Elma Bahçesi", 13, new Color(0.96f, 0.90f, 0.80f), TextAnchor.MiddleLeft,
                new Vector2(0.04f, 0.14f), new Vector2(0.62f, 0.48f), Vector2.zero, Vector2.zero, FontStyle.Normal);
            millionTxt = MakeText(topLeft.transform, "0 / 1.000.000", 12, Color.white, TextAnchor.MiddleRight,
                new Vector2(0.60f, 0.14f), new Vector2(0.96f, 0.48f), Vector2.zero, Vector2.zero);
            var barBg = MakePanel(topLeft.transform, "BarBg", new Color(1f, 1f, 1f, 0.15f),
                new Vector2(0.04f, 0.05f), new Vector2(0.96f, 0.12f), Vector2.zero, Vector2.zero);
            var fillGO = MakePanel(barBg.transform, "Fill", new Color(0.95f, 0.65f, 0.18f, 1f), Vector2.zero, new Vector2(0f, 1f), Vector2.zero, Vector2.zero);
            millionFill = fillGO.GetComponent<Image>();

            // Minimap top-right
            minimapTex = new Texture2D(MM_SIZE, MM_SIZE, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear };
            mmPixels = new Color32[MM_SIZE * MM_SIZE];
            var mmGO = new GameObject("Minimap", typeof(RectTransform), typeof(RawImage));
            mmGO.transform.SetParent(hudPanel.transform, false);
            var mrt = mmGO.GetComponent<RectTransform>();
            mrt.anchorMin = new Vector2(1f, 1f); mrt.anchorMax = new Vector2(1f, 1f);
            mrt.offsetMin = new Vector2(-148, -148); mrt.offsetMax = new Vector2(-18, -18);
            minimapImg = mmGO.GetComponent<RawImage>();
            minimapImg.texture = minimapTex;

            MakeButton(hudPanel.transform, "☀", new Color(0.12f, 0.11f, 0.10f, 0.72f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-148, -196), new Vector2(-108, -158), () => gm.ApplyMood(gm.moodIndex + 1));
            MakeButton(hudPanel.transform, "🔊", new Color(0.12f, 0.11f, 0.10f, 0.72f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-102, -196), new Vector2(-62, -158), () => gm.audioSys.SetEnabled(!gm.audioSys.soundEnabled));
            MakeButton(hudPanel.transform, "❚❚", new Color(0.12f, 0.11f, 0.10f, 0.72f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-56, -196), new Vector2(-18, -158), () => gm.TogglePause());

            // Action pad bottom-right
            MakeButton(hudPanel.transform, "TOPLA (E)", new Color(0.84f, 0.56f, 0.18f, 0.88f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-148, 22), new Vector2(-20, 82), () => gm.TriggerPrimaryAction());
            var ohBtn = MakeButton(hudPanel.transform, "TEK VURUŞ", new Color(0.76f, 0.24f, 0.16f, 0.88f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-148, 92), new Vector2(-20, 144), () => gm.TriggerOneHitSkill());
            oneHitTxt = ohBtn.GetComponentInChildren<Text>();
            var vBtn = MakeButton(hudPanel.transform, "ARAÇ (F)", new Color(0.20f, 0.52f, 0.34f, 0.88f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-286, 22), new Vector2(-158, 74), () => gm.ToggleVehicle());
            vehBtnTxt = vBtn.GetComponentInChildren<Text>();
            MakeButton(hudPanel.transform, "KOŞ", new Color(0.24f, 0.36f, 0.54f, 0.82f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-286, 84), new Vector2(-158, 134), () => { if (gm.player != null) gm.player.virtualSprintHeld = !gm.player.virtualSprintHeld; });

            // Mobile Touch Look Pad (right half behind buttons)
            var lookGO = new GameObject("LookPad", typeof(RectTransform), typeof(Image), typeof(TouchLookPad));
            lookGO.transform.SetParent(hudPanel.transform, false);
            lookGO.transform.SetAsFirstSibling();
            var lrt = lookGO.GetComponent<RectTransform>();
            lrt.anchorMin = new Vector2(0.35f, 0f); lrt.anchorMax = Vector2.one; lrt.offsetMin = Vector2.zero; lrt.offsetMax = Vector2.zero;
            lookGO.GetComponent<Image>().color = new Color(0, 0, 0, 0);
            lookGO.GetComponent<TouchLookPad>().gm = gm;

            // Mobile Virtual Joystick (bottom-left)
            var joyGO = MakePanel(hudPanel.transform, "VirtualJoystick", new Color(1f, 1f, 1f, 0.14f),
                new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(28, 28), new Vector2(148, 148));
            var knob = MakePanel(joyGO.transform, "Knob", new Color(0.95f, 0.78f, 0.48f, 0.72f),
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-24, -24), new Vector2(24, 24));
            var vj = joyGO.AddComponent<VirtualJoystick>();
            vj.player = gm != null ? gm.player : null;
            vj.handle = knob.GetComponent<RectTransform>();
        }

        private void BuildWorkshopModal()
        {
            workshopPanel = MakePanel(canvas.transform, "WorkshopModal", new Color(0.06f, 0.05f, 0.04f, 0.84f), Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var box = MakePanel(workshopPanel.transform, "Box", new Color(0.14f, 0.12f, 0.10f, 0.96f),
                new Vector2(0.14f, 0.10f), new Vector2(0.86f, 0.90f), Vector2.zero, Vector2.zero);
            MakeText(box.transform, "GELİŞTİRME KULÜBESİ", 26, new Color(1f, 0.82f, 0.45f), TextAnchor.MiddleLeft,
                new Vector2(0.04f, 0.86f), new Vector2(0.56f, 0.97f), Vector2.zero, Vector2.zero);
            wsHeaderGold = MakeText(box.transform, "0 Altın", 20, Color.white, TextAnchor.MiddleRight,
                new Vector2(0.58f, 0.86f), new Vector2(0.84f, 0.97f), Vector2.zero, Vector2.zero);
            MakeButton(box.transform, "✕", new Color(0.55f, 0.20f, 0.16f, 0.9f),
                new Vector2(0.88f, 0.88f), new Vector2(0.96f, 0.96f), Vector2.zero, Vector2.zero, () => gm.CloseWorkshop());
            MakeButton(box.transform, "EŞYALAR", new Color(0.28f, 0.24f, 0.18f, 1f),
                new Vector2(0.04f, 0.76f), new Vector2(0.28f, 0.84f), Vector2.zero, Vector2.zero, () => { showSkillsTab = false; RebuildWorkshopRows(); });
            MakeButton(box.transform, "YETENEKLER", new Color(0.28f, 0.24f, 0.18f, 1f),
                new Vector2(0.30f, 0.76f), new Vector2(0.54f, 0.84f), Vector2.zero, Vector2.zero, () => { showSkillsTab = true; RebuildWorkshopRows(); });
            var list = MakePanel(box.transform, "List", new Color(0f, 0f, 0f, 0f),
                new Vector2(0.04f, 0.05f), new Vector2(0.96f, 0.72f), Vector2.zero, Vector2.zero);
            wsListRoot = list.transform;
        }

        private void RebuildWorkshopRows()
        {
            for (int i = wsListRoot.childCount - 1; i >= 0; i--) Destroy(wsListRoot.GetChild(i).gameObject);
            wsHeaderGold.text = $"{gm.save.gold:N0} Altın";

            if (!showSkillsTab)
            {
                for (int i = 0; i < GameBalance.GEAR_TIERS.Length; i++)
                {
                    var g = GameBalance.GEAR_TIERS[i];
                    float y1 = 1f - i * 0.24f;
                    float y0 = y1 - 0.21f;
                    var row = MakePanel(wsListRoot, g.id, new Color(0.22f, 0.19f, 0.16f, 0.92f),
                        new Vector2(0f, y0), new Vector2(1f, y1), Vector2.zero, Vector2.zero);
                    MakeText(row.transform, $"{g.name}  ({g.capacity:N0} meyve)", 19, Color.white, TextAnchor.MiddleLeft,
                        new Vector2(0.03f, 0.50f), new Vector2(0.70f, 0.92f), Vector2.zero, Vector2.zero);
                    MakeText(row.transform, g.desc, 14, new Color(0.84f, 0.80f, 0.72f), TextAnchor.MiddleLeft,
                        new Vector2(0.03f, 0.10f), new Vector2(0.70f, 0.48f), Vector2.zero, Vector2.zero, FontStyle.Normal);
                    bool owned = gm.save.ownedGear.Contains(g.id);
                    bool eq = gm.save.equippedGear == g.id;
                    string lbl = eq ? "TAKILI" : owned ? "KUŞAN" : $"{g.cost:N0} A";
                    string gid = g.id;
                    MakeButton(row.transform, lbl, eq ? new Color(0.24f, 0.56f, 0.34f) : new Color(0.82f, 0.52f, 0.16f),
                        new Vector2(0.74f, 0.18f), new Vector2(0.97f, 0.82f), Vector2.zero, Vector2.zero, () => { gm.BuyOrEquipGear(gid); RebuildWorkshopRows(); });
                }
            }
            else
            {
                for (int i = 0; i < GameBalance.SKILLS.Length; i++)
                {
                    var s = GameBalance.SKILLS[i];
                    int lv = GameBalance.GetSkillLevel(gm.save, s.id);
                    int cost = GameBalance.GetSkillCost(s, lv);
                    float y1 = 1f - i * 0.24f;
                    float y0 = y1 - 0.21f;
                    var row = MakePanel(wsListRoot, s.id, new Color(0.22f, 0.19f, 0.16f, 0.92f),
                        new Vector2(0f, y0), new Vector2(1f, y1), Vector2.zero, Vector2.zero);
                    MakeText(row.transform, $"{s.name}  (Sv {lv}/{s.maxLevel})", 19, new Color(1f, 0.86f, 0.56f), TextAnchor.MiddleLeft,
                        new Vector2(0.03f, 0.50f), new Vector2(0.70f, 0.92f), Vector2.zero, Vector2.zero);
                    MakeText(row.transform, s.desc, 14, new Color(0.84f, 0.80f, 0.72f), TextAnchor.MiddleLeft,
                        new Vector2(0.03f, 0.10f), new Vector2(0.70f, 0.48f), Vector2.zero, Vector2.zero, FontStyle.Normal);
                    string sid = s.id;
                    string lbl = lv >= s.maxLevel ? "MAX" : $"{cost:N0} A";
                    MakeButton(row.transform, lbl, lv >= s.maxLevel ? new Color(0.26f, 0.44f, 0.30f) : new Color(0.76f, 0.34f, 0.18f),
                        new Vector2(0.74f, 0.18f), new Vector2(0.97f, 0.82f), Vector2.zero, Vector2.zero, () => { gm.BuySkill(sid); RebuildWorkshopRows(); });
                }
            }
        }

        private void BuildPauseModal()
        {
            pausePanel = MakePanel(canvas.transform, "PauseModal", new Color(0.05f, 0.04f, 0.04f, 0.75f), Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            MakeText(pausePanel.transform, "DURAKLATILDI", 34, Color.white, TextAnchor.MiddleCenter,
                new Vector2(0.30f, 0.66f), new Vector2(0.70f, 0.76f), Vector2.zero, Vector2.zero);
            MakeButton(pausePanel.transform, "DEVAM ET", new Color(0.86f, 0.54f, 0.16f),
                new Vector2(0.38f, 0.50f), new Vector2(0.62f, 0.60f), Vector2.zero, Vector2.zero, () => gm.TogglePause());
            MakeButton(pausePanel.transform, "AYARLAR", new Color(0.20f, 0.18f, 0.16f),
                new Vector2(0.38f, 0.37f), new Vector2(0.62f, 0.47f), Vector2.zero, Vector2.zero, () => { settingsReturnToPause = true; gm.OpenSettings(); });
            MakeButton(pausePanel.transform, "ANA MENÜ", new Color(0.36f, 0.16f, 0.14f),
                new Vector2(0.38f, 0.24f), new Vector2(0.62f, 0.34f), Vector2.zero, Vector2.zero, () => gm.ReturnToMainMenu());
        }

        private Text setSoundTxt, setMoodTxt, setGfxTxt;

        private void BuildSettingsModal()
        {
            settingsPanel = MakePanel(canvas.transform, "SettingsModal", new Color(0.05f, 0.04f, 0.04f, 0.84f), Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            MakeText(settingsPanel.transform, "AYARLAR", 34, new Color(1f, 0.84f, 0.48f), TextAnchor.MiddleCenter,
                new Vector2(0.30f, 0.72f), new Vector2(0.70f, 0.82f), Vector2.zero, Vector2.zero);
            var sb = MakeButton(settingsPanel.transform, "Ses: Açık", new Color(0.22f, 0.20f, 0.18f),
                new Vector2(0.35f, 0.57f), new Vector2(0.65f, 0.66f), Vector2.zero, Vector2.zero, () => { if (gm.audioSys != null) gm.audioSys.SetEnabled(!gm.audioSys.soundEnabled); RefreshSettingsLabels(); });
            setSoundTxt = sb.GetComponentInChildren<Text>();
            var mb = MakeButton(settingsPanel.transform, "Atmosfer: Keskin Gün Batımı", new Color(0.22f, 0.20f, 0.18f),
                new Vector2(0.35f, 0.45f), new Vector2(0.65f, 0.54f), Vector2.zero, Vector2.zero, () => { gm.ApplyMood(gm.moodIndex + 1); RefreshSettingsLabels(); });
            setMoodTxt = mb.GetComponentInChildren<Text>();
            var gb = MakeButton(settingsPanel.transform, "Grafik: Yüksek", new Color(0.22f, 0.20f, 0.18f),
                new Vector2(0.35f, 0.33f), new Vector2(0.65f, 0.42f), Vector2.zero, Vector2.zero, () => { gm.ApplyGraphicsQuality(!gm.highGfx); RefreshSettingsLabels(); });
            setGfxTxt = gb.GetComponentInChildren<Text>();
            MakeButton(settingsPanel.transform, "İlerlemeyi Sıfırla", new Color(0.55f, 0.16f, 0.14f),
                new Vector2(0.35f, 0.21f), new Vector2(0.65f, 0.30f), Vector2.zero, Vector2.zero, () => { gm.ResetProgress(); gm.CloseSettings(); });
            MakeButton(settingsPanel.transform, "TAMAM", new Color(0.86f, 0.54f, 0.16f),
                new Vector2(0.40f, 0.09f), new Vector2(0.60f, 0.18f), Vector2.zero, Vector2.zero, () => gm.CloseSettings());
        }

        private void RefreshSettingsLabels()
        {
            if (gm == null) return;
            if (setSoundTxt != null) setSoundTxt.text = gm.audioSys != null && gm.audioSys.soundEnabled ? "Ses: Açık" : "Ses: Kapalı";
            if (setMoodTxt != null) setMoodTxt.text = $"Atmosfer: {GameManager.MOODS[gm.moodIndex].name}";
            if (setGfxTxt != null) setGfxTxt.text = gm.highGfx ? "Grafik: Yüksek (URP)" : "Grafik: Akıcı";
        }

        public void SetPhase(GamePhase p)
        {
            if (menuPanel != null) menuPanel.SetActive(p == GamePhase.Start);
            if (hudPanel != null) { hudPanel.SetActive(p == GamePhase.Playing); var vj = hudPanel.GetComponentInChildren<VirtualJoystick>(true); if (vj != null && gm != null) vj.player = gm.player; }
            if (workshopPanel != null) { workshopPanel.SetActive(p == GamePhase.Workshop); if (p == GamePhase.Workshop) RebuildWorkshopRows(); }
            if (pausePanel != null) pausePanel.SetActive(p == GamePhase.Pause);
            if (settingsPanel != null) { settingsPanel.SetActive(p == GamePhase.Settings); if (p == GamePhase.Settings) RefreshSettingsLabels(); }
            RefreshAll();
        }

        public void RefreshAll()
        {
            if (gm == null || gm.save == null) return;
            if (menuProgTxt != null) menuProgTxt.text = $"{gm.save.GetTotalPicked():N0} / 1.000.000 Meyve";
            RefreshSettingsLabels();
        }

        public void TickHUD(float dt)
        {
            hudTimer -= dt;
            if (gm == null || gm.save == null || gm.phase != GamePhase.Playing || hudTimer > 0f) return;
            hudTimer = 0.12f;
            if (gm.player == null && gm.vehicle == null) return;

            Vector3 actor = gm.inVehicle && gm.vehicle != null ? gm.vehicle.transform.position : gm.player.transform.position;
            goldTxt.text = $"🪙 {gm.save.gold:N0}";
            loadTxt.text = $"🧺 {gm.save.GetLoadCount():N0} / {GameBalance.GetGearCapacity(gm.save):N0}";
            zoneTxt.text = WorldConfig.GetZoneName(actor.x, actor.z);
            stageTxt.text = !gm.save.unlockedPear ? "Aşama 1: Elma Bahçesi" : !gm.save.unlockedOrange ? "Aşama 2: Armut Bahçesi" : "Tüm Bahçeler Açık";
            int total = gm.save.GetTotalPicked();
            millionTxt.text = $"{total:N0} / 1.000.000";
            millionFill.rectTransform.anchorMax = new Vector2(Mathf.Clamp01(total / (float)WorldConfig.MILLION_GOAL), 1f);
            oneHitTxt.text = gm.save.skillOneHit < 1 ? "🔒 TEK VURUŞ" : gm.oneHitCooldown > 0f ? $"{Mathf.CeilToInt(gm.oneHitCooldown)}s" : "TEK VURUŞ (Q)";
            vehBtnTxt.gameObject.transform.parent.gameObject.SetActive(gm.save.ownedGear.Contains("tasima_arabasi"));
            vehBtnTxt.text = gm.inVehicle ? "İN (F)" : "BİN (F)";

            DrawAdaptiveMinimap(actor);
        }

        private void DrawAdaptiveMinimap(Vector3 actor)
        {
            float distO = Mathf.Sqrt(actor.x * actor.x + actor.z * actor.z);
            float viewR = Mathf.Min(66000f, Mathf.Max(150f, distO * 1.55f));
            float half = MM_SIZE * 0.5f;
            float invScale = viewR / (half * 0.94f);

            for (int py = 0; py < MM_SIZE; py++)
            {
                for (int px = 0; px < MM_SIZE; px++)
                {
                    float dx = px - half;
                    float dy = py - half;
                    if (dx * dx + dy * dy > half * half) { mmPixels[py * MM_SIZE + px] = new Color32(0, 0, 0, 0); continue; }
                    float wx = dx * invScale;
                    float wz = dy * invScale;
                    Color32 col = new Color32(37, 48, 32, 235);
                    int oi = WorldConfig.OrchardIndexAt(wx, wz, 0f);
                    if (oi >= 0)
                    {
                        bool un = gm.save.IsUnlocked((FruitKind)oi);
                        col = !un ? new Color32(60, 60, 56, 235)
                            : oi == 0 ? new Color32(168, 46, 42, 235)
                            : oi == 1 ? new Color32(128, 154, 54, 235)
                            : new Color32(214, 108, 32, 235);
                    }
                    else if (Vector2.Distance(new Vector2(wx, wz), WorldConfig.POND_POS) < WorldConfig.POND_RADIUS)
                        col = new Color32(46, 114, 138, 245);
                    else if (wx * wx + wz * wz < 28f * 28f)
                        col = new Color32(226, 208, 178, 255);
                    else if (WorldConfig.IsOnPath(wx, wz, 0f))
                        col = new Color32(210, 184, 142, 240);

                    mmPixels[py * MM_SIZE + px] = col;
                }
            }
            // Player white marker dot
            int ax = Mathf.Clamp(Mathf.RoundToInt(half + actor.x / invScale), 2, MM_SIZE - 3);
            int ay = Mathf.Clamp(Mathf.RoundToInt(half + actor.z / invScale), 2, MM_SIZE - 3);
            for (int oy = -2; oy <= 2; oy++)
                for (int ox = -2; ox <= 2; ox++)
                    mmPixels[(ay + oy) * MM_SIZE + (ax + ox)] = new Color32(255, 250, 240, 255);

            minimapTex.SetPixels32(mmPixels);
            minimapTex.Apply(false);
        }
    }
}
