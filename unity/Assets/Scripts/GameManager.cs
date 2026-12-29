using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace OneMillionFruit
{
    public struct MoodPreset
    {
        public string name;
        public Color fogColor;
        public float fogDensity;
        public Color sunColor;
        public float sunIntensity;
        public Vector3 sunEuler;
        public float postExposure;
        public float bloomIntensity;
        public bool dusk;
    }

    public struct GateVisualRef
    {
        public FruitKind lockedKind;
        public Transform leftLeaf;
        public Transform rightLeaf;
        public Vector3 worldPos;
        public float openProgress;
    }

    /// <summary>
    /// Central orchestrator for One Million Fruit (Unity 6 URP):
    /// Main menu sunset orbit, 4 lighting moods with live URP Volume tuning,
    /// Geliştirme Kulübesi upgrades, Market auto-sell, 200s One-Hit Harvest,
    /// swinging stage gates, adaptive 3-sector Minimap, windmill/wildlife animation,
    /// and strict zero-"toplandı" HUD state!
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public PlayerController player;
        public DrivableVehicle vehicle;
        public OrchardStreamer streamer;
        public FruitPhysicsPool physicsPool;
        public ProceduralAudio audioSys;
        public GameUI ui;
        public Light sunLight;
        public Volume globalVolume;
        public ReflectionProbe envProbe;
        public Transform windmillHub;
        public Transform[] butterflies;
        public Transform[] birds;

        [HideInInspector] public SaveData save;
        [HideInInspector] public GamePhase phase = GamePhase.Start;
        [HideInInspector] public bool inVehicle;
        [HideInInspector] public float oneHitCooldown;
        [HideInInspector] public int moodIndex;
        [HideInInspector] public bool highGfx = true;
        [HideInInspector] public float lookSensitivity = 1f;
        [HideInInspector] public List<GateVisualRef> stageGates = new List<GateVisualRef>();

        public static readonly MoodPreset[] MOODS =
        {
            new MoodPreset { name="Keskin Gün Batımı", fogColor=new Color(0.85f,0.60f,0.44f), fogDensity=0.00085f, sunColor=new Color(1f,0.78f,0.49f), sunIntensity=2.85f, sunEuler=new Vector3(17f,-128f,0f), postExposure=0.22f, bloomIntensity=0.38f, dusk=true },
            new MoodPreset { name="Altın Saat", fogColor=new Color(0.83f,0.74f,0.63f), fogDensity=0.00075f, sunColor=new Color(1f,0.84f,0.58f), sunIntensity=2.9f, sunEuler=new Vector3(28f,-122f,0f), postExposure=0.18f, bloomIntensity=0.30f, dusk=false },
            new MoodPreset { name="Parlak Gün", fogColor=new Color(0.82f,0.86f,0.88f), fogDensity=0.00062f, sunColor=new Color(1f,0.96f,0.88f), sunIntensity=3.0f, sunEuler=new Vector3(52f,48f,0f), postExposure=0.08f, bloomIntensity=0.22f, dusk=false },
            new MoodPreset { name="Alacakaranlık", fogColor=new Color(0.21f,0.26f,0.34f), fogDensity=0.00115f, sunColor=new Color(0.64f,0.77f,0.93f), sunIntensity=1.65f, sunEuler=new Vector3(26f,-132f,0f), postExposure=0.28f, bloomIntensity=0.48f, dusk=true },
        };

        private bool workshopExitLock;
        private float sellTick;
        private float envTime;
        private Vector3[] bfHomes;
        private Vector3[] birdHomes;

        private void Start()
        {
            save = GameBalance.LoadSave();
            highGfx = PlayerPrefs.GetInt("omf_highgfx", 1) == 1;
            lookSensitivity = PlayerPrefs.GetFloat("omf_sens", 1f);
            bool snd = PlayerPrefs.GetInt("omf_sound", 1) == 1;
            if (audioSys != null) audioSys.SetEnabled(snd);

            if (player != null)
            {
                player.transform.position = new Vector3(WorldConfig.PLAYER_SPAWN.x, WorldConfig.GetTerrainHeight(WorldConfig.PLAYER_SPAWN.x, WorldConfig.PLAYER_SPAWN.z), WorldConfig.PLAYER_SPAWN.z);
                player.EquipGearVisual(save.equippedGear);
                player.SetRigVisible(false);
            }
            if (vehicle != null)
            {
                vehicle.transform.position = new Vector3(WorldConfig.VEHICLE_SPAWN.x, WorldConfig.GetTerrainHeight(WorldConfig.VEHICLE_SPAWN.x, WorldConfig.VEHICLE_SPAWN.z), WorldConfig.VEHICLE_SPAWN.z);
                vehicle.gameObject.SetActive(save.ownedGear.Contains("tasima_arabasi"));
                vehicle.SyncCargoVisuals(save, physicsPool);
            }

            if (butterflies != null)
            {
                bfHomes = new Vector3[butterflies.Length];
                for (int i = 0; i < butterflies.Length; i++) bfHomes[i] = butterflies[i] != null ? butterflies[i].position : Vector3.zero;
            }
            if (birds != null)
            {
                birdHomes = new Vector3[birds.Length];
                for (int i = 0; i < birds.Length; i++) birdHomes[i] = birds[i] != null ? birds[i].position : Vector3.zero;
            }

            ApplyMood(0);
            ApplyGraphicsQuality(highGfx);
            ui?.RefreshAll();
        }

        public void StartGame()
        {
            phase = GamePhase.Playing;
            player?.SetRigVisible(!inVehicle);
            Cursor.lockState = Application.isMobilePlatform ? CursorLockMode.None : CursorLockMode.Locked;
            Cursor.visible = Application.isMobilePlatform;
            ui?.SetPhase(phase);
        }

        public void OpenSettings() { phase = GamePhase.Settings; UnlockCursor(); ui?.SetPhase(phase); }
        public void CloseSettings() { phase = ui != null && ui.settingsReturnToPause ? GamePhase.Pause : GamePhase.Start; ui?.SetPhase(phase); }
        public void TogglePause()
        {
            if (phase == GamePhase.Playing) { phase = GamePhase.Pause; UnlockCursor(); }
            else if (phase == GamePhase.Pause) { phase = GamePhase.Playing; if (!Application.isMobilePlatform) { Cursor.lockState = CursorLockMode.Locked; Cursor.visible = false; } }
            ui?.SetPhase(phase);
        }
        public void CloseWorkshop()
        {
            workshopExitLock = true;
            phase = GamePhase.Playing;
            if (!Application.isMobilePlatform) { Cursor.lockState = CursorLockMode.Locked; Cursor.visible = false; }
            ui?.SetPhase(phase);
        }
        public void ReturnToMainMenu()
        {
            if (inVehicle) ExitVehicle();
            phase = GamePhase.Start;
            player?.SetRigVisible(false);
            UnlockCursor();
            ui?.SetPhase(phase);
        }
        public void ResetProgress()
        {
            save = new SaveData();
            GameBalance.PersistSave(save);
            oneHitCooldown = 0f;
            if (inVehicle) ExitVehicle();
            if (vehicle != null) vehicle.gameObject.SetActive(false);
            streamer?.ResetAllTrees();
            player?.EquipGearVisual("sepet");
            if (player != null) player.transform.position = new Vector3(WorldConfig.PLAYER_SPAWN.x, WorldConfig.GetTerrainHeight(WorldConfig.PLAYER_SPAWN.x, WorldConfig.PLAYER_SPAWN.z), WorldConfig.PLAYER_SPAWN.z);
            ui?.RefreshAll();
        }

        private void UnlockCursor() { Cursor.lockState = CursorLockMode.None; Cursor.visible = true; }

        public void ApplyMood(int idx)
        {
            moodIndex = (idx + MOODS.Length) % MOODS.Length;
            var m = MOODS[moodIndex];
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = m.fogColor;
            RenderSettings.fogDensity = m.fogDensity;
            if (sunLight != null)
            {
                sunLight.color = m.sunColor;
                sunLight.intensity = m.sunIntensity;
                sunLight.transform.rotation = Quaternion.Euler(m.sunEuler);
            }
            if (globalVolume != null && globalVolume.profile != null)
            {
                if (globalVolume.profile.TryGet(out ColorAdjustments ca)) ca.postExposure.value = m.postExposure;
                if (globalVolume.profile.TryGet(out Bloom bl)) bl.intensity.value = m.bloomIntensity;
            }
            if (envProbe != null) envProbe.RenderProbe();
        }

        public void ApplyGraphicsQuality(bool high)
        {
            highGfx = high;
            PlayerPrefs.SetInt("omf_highgfx", high ? 1 : 0);
            QualitySettings.SetQualityLevel(high ? 0 : 0, true);
            if (sunLight != null) sunLight.shadows = high ? LightShadows.Soft : LightShadows.Hard;
            if (globalVolume != null) globalVolume.enabled = high;
        }

        public void ToggleVehicle()
        {
            if (!save.ownedGear.Contains("tasima_arabasi")) return;
            if (inVehicle) ExitVehicle();
            else EnterVehicle();
        }

        private void EnterVehicle()
        {
            inVehicle = true;
            player?.SetRigVisible(false);
            vehicle?.SyncCargoVisuals(save, physicsPool);
        }

        private void ExitVehicle()
        {
            inVehicle = false;
            if (player != null && vehicle != null)
            {
                Vector3 side = vehicle.transform.position - vehicle.transform.right * 2.2f;
                side.y = WorldConfig.GetTerrainHeight(side.x, side.z);
                player.transform.position = side;
                player.velocity = Vector3.zero;
                player.SetRigVisible(phase == GamePhase.Playing);
            }
            audioSys?.UpdateEngine(false, 0f);
        }

        public void TriggerPrimaryAction()
        {
            if (phase != GamePhase.Playing || streamer == null || player == null) return;
            if (!inVehicle && save.ownedGear.Contains("tasima_arabasi") && vehicle != null)
            {
                if (Vector3.Distance(player.transform.position, vehicle.transform.position) < 3.8f) { EnterVehicle(); return; }
            }
            Vector3 actor = inVehicle && vehicle != null ? vehicle.transform.position : player.transform.position;
            Vector3 look = player.playerCamera != null ? player.playerCamera.transform.forward : Vector3.forward;
            var tree = streamer.FindBestTreeInRange(actor, look, save, 6.2f);
            if (tree != null) HarvestTree(tree, GameBalance.GetPickPower(save), false);
        }

        public void TriggerOneHitSkill()
        {
            if (phase != GamePhase.Playing || save.skillOneHit < 1 || oneHitCooldown > 0f || streamer == null) return;
            Vector3 actor = inVehicle && vehicle != null ? vehicle.transform.position : player.transform.position;
            Vector3 look = player.playerCamera != null ? player.playerCamera.transform.forward : Vector3.forward;
            var tree = streamer.FindBestTreeInRange(actor, look, save, 10.5f);
            if (tree != null && HarvestTree(tree, tree.remaining, true))
                oneHitCooldown = GameBalance.ONE_HIT_COOLDOWN;
        }

        private bool HarvestTree(TreeRecord tree, int amount, bool isOneHit)
        {
            if (tree == null || tree.remaining <= 0) return false;
            int cap = GameBalance.GetGearCapacity(save);
            int space = Mathf.Max(0, cap - save.GetLoadCount());
            int take = isOneHit ? tree.remaining : Mathf.Min(tree.remaining, Mathf.Min(amount, space));
            if (!isOneHit && space <= 0) { audioSys?.PlayError(); return false; }
            if (take <= 0) return false;

            tree.remaining -= take;
            tree.shakeTimer = isOneHit ? 1.2f : 0.45f;
            streamer.MarkTreeChanged(tree, envTime);

            int toBag = Mathf.Min(take, space);
            int overflow = take - toBag;
            save.AddLoad(tree.kind, toBag);
            if (overflow > 0)
            {
                long earned = Mathf.RoundToInt(overflow * GameBalance.FRUIT_VALUES[(int)tree.kind] * GameBalance.GetSellMult(save));
                save.gold += earned;
                save.totalEarned += earned;
            }
            save.AddPicked(tree.kind, take);
            CheckStageUnlocks();
            GameBalance.PersistSave(save);

            Transform collector = inVehicle && vehicle != null ? vehicle.transform : player.transform;
            Vector3 top = tree.pos + Vector3.up * (tree.isGiant ? 6.5f : 4.2f);
            physicsPool?.SpawnHarvestAvalanche(top, collector, tree.kind, take, isOneHit);
            if (inVehicle) vehicle?.SyncCargoVisuals(save, physicsPool);

            if (isOneHit) audioSys?.PlayOneHitHarvest();
            else audioSys?.PlayPick(take);
            if (player != null) player.pickAnim = 1f;
            return true;
        }

        private void CheckStageUnlocks()
        {
            if (!save.unlockedPear && save.pickedApple >= GameBalance.STAGE1_NEED_APPLE) save.unlockedPear = true;
            if (!save.unlockedOrange && save.pickedPear >= GameBalance.STAGE2_NEED_PEAR) save.unlockedOrange = true;
        }

        public bool BuyOrEquipGear(string id)
        {
            if (save.ownedGear.Contains(id)) { save.equippedGear = id; player?.EquipGearVisual(id); GameBalance.PersistSave(save); return true; }
            foreach (var g in GameBalance.GEAR_TIERS)
            {
                if (g.id != id) continue;
                bool reqOk = string.IsNullOrEmpty(g.reqId) || save.ownedGear.Contains(g.reqId);
                if (!reqOk || save.gold < g.cost) { audioSys?.PlayError(); return false; }
                save.gold -= g.cost;
                save.ownedGear.Add(g.id);
                save.equippedGear = g.id;
                player?.EquipGearVisual(g.id);
                if (g.id == "tasima_arabasi" && vehicle != null) vehicle.gameObject.SetActive(true);
                audioSys?.PlaySell();
                GameBalance.PersistSave(save);
                return true;
            }
            return false;
        }

        public bool BuySkill(string id)
        {
            foreach (var sk in GameBalance.SKILLS)
            {
                if (sk.id != id) continue;
                int lv = GameBalance.GetSkillLevel(save, id);
                int cost = GameBalance.GetSkillCost(sk, lv);
                if (lv >= sk.maxLevel || save.gold < cost) { audioSys?.PlayError(); return false; }
                save.gold -= cost;
                if (id == "one_hit") save.skillOneHit++;
                else if (id == "harvest") save.skillHarvest++;
                else if (id == "speed") save.skillSpeed++;
                else if (id == "value") save.skillValue++;
                audioSys?.PlaySell();
                GameBalance.PersistSave(save);
                return true;
            }
            return false;
        }

        private Vector3 ResolveWorldCollisions(Vector3 pos)
        {
            float r = inVehicle ? 1.85f : 0.58f;
            float dC = Mathf.Sqrt(pos.x * pos.x + pos.z * pos.z);
            if (dC > WorldConfig.PLAY_RADIUS - 2f)
            {
                float k = (WorldConfig.PLAY_RADIUS - 2f) / dC;
                pos.x *= k; pos.z *= k;
            }
            float dp = Vector2.Distance(new Vector2(pos.x, pos.z), WorldConfig.POND_POS);
            if (dp < WorldConfig.POND_RADIUS - 1.5f)
            {
                float k = (WorldConfig.POND_RADIUS - 1.5f) / Mathf.Max(0.01f, dp);
                pos.x = WorldConfig.POND_POS.x + (pos.x - WorldConfig.POND_POS.x) * k;
                pos.z = WorldConfig.POND_POS.y + (pos.z - WorldConfig.POND_POS.y) * k;
            }
            if (!save.unlockedPear) WorldConfig.PushOutOfOrchard(WorldConfig.ORCHARDS[1], ref pos, r + 1.2f);
            if (!save.unlockedOrange) WorldConfig.PushOutOfOrchard(WorldConfig.ORCHARDS[2], ref pos, r + 1.2f);
            return pos;
        }

        private void Update()
        {
            float dt = Mathf.Min(0.05f, Time.deltaTime);
            envTime += dt;
            if (oneHitCooldown > 0f) oneHitCooldown = Mathf.Max(0f, oneHitCooldown - dt);

            if (Input.GetKeyDown(KeyCode.Escape))
            {
                if (phase == GamePhase.Workshop) CloseWorkshop();
                else if (phase == GamePhase.Settings) CloseSettings();
                else if (phase == GamePhase.Playing || phase == GamePhase.Pause) TogglePause();
            }

            if (phase == GamePhase.Playing)
            {
                if (!Application.isMobilePlatform && Cursor.lockState == CursorLockMode.Locked)
                    player?.AddLookDelta(Input.GetAxis("Mouse X") * 2.2f, Input.GetAxis("Mouse Y") * 2.2f, lookSensitivity);
                bool uiHit = UnityEngine.EventSystems.EventSystem.current != null && UnityEngine.EventSystems.EventSystem.current.IsPointerOverGameObject();
                if (Input.GetKeyDown(KeyCode.E) || (!Application.isMobilePlatform && !uiHit && Input.GetMouseButtonDown(0))) TriggerPrimaryAction();
                if (Input.GetKeyDown(KeyCode.Q)) TriggerOneHitSkill();
                if (Input.GetKeyDown(KeyCode.F)) ToggleVehicle();
                if (Input.GetKeyDown(KeyCode.M)) ApplyMood(moodIndex + 1);

                if (inVehicle && vehicle != null)
                {
                    Vector2 mv = player != null ? player.virtualMoveInput : Vector2.zero;
                    bool sp = player != null && player.virtualSprintHeld;
                    Camera cam = player != null ? player.playerCamera : Camera.main;
                    float pitch = player != null ? player.pitch : 0f;
                    vehicle.TickDriving(dt, mv, sp, cam, pitch, save, audioSys,
                        (range) =>
                        {
                            var t = streamer != null ? streamer.FindBestTreeInRange(vehicle.transform.position, vehicle.transform.forward, save, range) : null;
                            if (t != null) HarvestTree(t, Mathf.Max(1, Mathf.RoundToInt(GameBalance.GetPickPower(save) * 0.45f)), false);
                        }, ResolveWorldCollisions);
                }
                else
                {
                    player?.TickMovement(dt, save, streamer, audioSys, oneHitCooldown, ResolveWorldCollisions);
                }

                if (player == null && vehicle == null) return;
                Vector3 actor = inVehicle && vehicle != null ? vehicle.transform.position : player.transform.position;
                // Auto-sell at Köy Pazarı
                sellTick -= dt;
                if (sellTick <= 0f && save.GetLoadCount() > 0 && Vector2.Distance(new Vector2(actor.x, actor.z), new Vector2(WorldConfig.MARKET_POS.x, WorldConfig.MARKET_POS.z)) < 7.8f)
                {
                    long earned = 0;
                    for (int k = 0; k < 3; k++)
                    {
                        int n = save.GetLoad((FruitKind)k);
                        earned += Mathf.RoundToInt(n * GameBalance.FRUIT_VALUES[k] * GameBalance.GetSellMult(save));
                    }
                    save.gold += earned;
                    save.totalEarned += earned;
                    save.ClearLoad();
                    if (inVehicle) vehicle?.SyncCargoVisuals(save, physicsPool);
                    audioSys?.PlaySell();
                    GameBalance.PersistSave(save);
                    sellTick = 0.5f;
                }

                // Enter Geliştirme Kulübesi (ONLY place for upgrades!)
                float dWs = Vector2.Distance(new Vector2(actor.x, actor.z), new Vector2(WorldConfig.WORKSHOP_POS.x, WorldConfig.WORKSHOP_POS.z));
                if (dWs < 6.0f && !workshopExitLock && !inVehicle)
                {
                    phase = GamePhase.Workshop;
                    UnlockCursor();
                    ui?.SetPhase(phase);
                }
                else if (dWs > 7.6f) workshopExitLock = false;
            }
            else if (phase == GamePhase.Start && player != null && player.playerCamera != null)
            {
                float a = envTime * 0.09f;
                player.playerCamera.transform.position = new Vector3(Mathf.Sin(a) * 22f, 8.2f, 16f + Mathf.Cos(a) * 10f);
                player.playerCamera.transform.LookAt(new Vector3(0f, 3f, -24f));
            }

            // Stream 136 km valley, 87.6M orchards, horizon LOD & stone walls around focus point
            Vector3 focus = inVehicle && vehicle != null ? vehicle.transform.position : (player != null ? player.transform.position : Vector3.zero);
            streamer?.TickStream(focus, envTime, dt);

            // Swing open unlocked wrought-iron stage gates
            for (int i = 0; i < stageGates.Count; i++)
            {
                var g = stageGates[i];
                float target = save.IsUnlocked(g.lockedKind) ? 1f : 0f;
                g.openProgress = Mathf.Lerp(g.openProgress, target, 1f - Mathf.Exp(-3.2f * dt));
                if (g.leftLeaf != null) g.leftLeaf.localRotation = Quaternion.Euler(0f, -g.openProgress * 85f, 0f);
                if (g.rightLeaf != null) g.rightLeaf.localRotation = Quaternion.Euler(0f, g.openProgress * 85f, 0f);
                stageGates[i] = g;
            }

            if (windmillHub != null) windmillHub.Rotate(0f, 0f, -32f * dt, Space.Self);
            if (butterflies != null && bfHomes != null)
            {
                for (int i = 0; i < butterflies.Length; i++)
                {
                    if (butterflies[i] == null) continue;
                    float a = envTime * (0.75f + (i % 5) * 0.14f) + i * 1.1f;
                    butterflies[i].position = bfHomes[i] + new Vector3(Mathf.Cos(a) * 4.5f, Mathf.Sin(envTime * 2.5f + i) * 0.55f, Mathf.Sin(a * 0.85f) * 4.5f);
                }
            }
            if (birds != null && birdHomes != null)
            {
                for (int i = 0; i < birds.Length; i++)
                {
                    if (birds[i] == null) continue;
                    float a = envTime * (0.22f + (i % 4) * 0.04f) + i * 0.9f;
                    birds[i].position = birdHomes[i] + new Vector3(Mathf.Cos(a) * 32f, Mathf.Sin(envTime * 1.4f + i) * 1.4f, Mathf.Sin(a) * 32f);
                    birds[i].rotation = Quaternion.Euler(0f, -a * Mathf.Rad2Deg, 0f);
                }
            }

            ui?.TickHUD(dt);
        }
    }
}
