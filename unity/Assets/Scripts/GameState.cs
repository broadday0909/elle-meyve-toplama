using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace OneMillionFruit
{
    public enum GamePhase { Start, Playing, Workshop, Pause, Settings }
    public enum FruitKind { Apple = 0, Pear = 1, Orange = 2 }

    [Serializable]
    public class GearTier
    {
        public string id;
        public string name;
        public string emoji;
        public string reqId;
        public int cost;
        public int capacity;
        public string desc;
    }

    [Serializable]
    public class SkillDef
    {
        public string id;
        public string name;
        public string desc;
        public int maxLevel;
        public int baseCost;
        public float costMult;
    }

    [Serializable]
    public class SaveData
    {
        public long gold = 0;
        public long totalEarned = 0;
        public int loadApple = 0;
        public int loadPear = 0;
        public int loadOrange = 0;
        public int pickedApple = 0;
        public int pickedPear = 0;
        public int pickedOrange = 0;
        public bool unlockedApple = true;
        public bool unlockedPear = false;
        public bool unlockedOrange = false;
        public string equippedGear = "sepet";
        public List<string> ownedGear = new List<string>();
        public int skillOneHit = 0;
        public int skillHarvest = 0;
        public int skillSpeed = 0;
        public int skillValue = 0;

        public int GetLoadCount() => loadApple + loadPear + loadOrange;
        public int GetTotalPicked() => pickedApple + pickedPear + pickedOrange;
        public int GetLoad(FruitKind k) => k == FruitKind.Apple ? loadApple : k == FruitKind.Pear ? loadPear : loadOrange;
        public void AddLoad(FruitKind k, int amount)
        {
            if (k == FruitKind.Apple) loadApple += amount;
            else if (k == FruitKind.Pear) loadPear += amount;
            else loadOrange += amount;
        }
        public void AddPicked(FruitKind k, int amount)
        {
            if (k == FruitKind.Apple) pickedApple += amount;
            else if (k == FruitKind.Pear) pickedPear += amount;
            else pickedOrange += amount;
        }
        public void ClearLoad() { loadApple = 0; loadPear = 0; loadOrange = 0; }
        public bool IsUnlocked(FruitKind k) => k == FruitKind.Apple ? unlockedApple : k == FruitKind.Pear ? unlockedPear : unlockedOrange;
    }

    public static class GameBalance
    {
        public static readonly int[] FRUIT_VALUES = { 2, 5, 11 };
        public static readonly string[] FRUIT_NAMES = { "Elma", "Armut", "Portakal" };
        public static readonly Color[] FRUIT_COLORS =
        {
            new Color(0.76f, 0.14f, 0.12f),
            new Color(0.58f, 0.66f, 0.22f),
            new Color(0.92f, 0.44f, 0.08f)
        };

        public const int STAGE1_NEED_APPLE = 500;
        public const int STAGE2_NEED_PEAR = 1200;
        public const int STAGE3_NEED_ORANGE = 2500;
        public const float ONE_HIT_COOLDOWN = 200f;

        public static readonly GearTier[] GEAR_TIERS =
        {
            new GearTier { id="kova", name="Ahşap Kova", emoji="🪣", reqId="", cost=120, capacity=200, desc="Gerçek demir çemberli meşe kova." },
            new GearTier { id="cuval", name="Keten Çuval", emoji="🛍", reqId="kova", cost=480, capacity=650, desc="Yüksek kapasiteli kalın hasat çuvalı." },
            new GearTier { id="el_arabasi", name="El Arabası", emoji="🛒", reqId="cuval", cost=1600, capacity=2200, desc="Tek tekerlekli geniş ahşap el arabası." },
            new GearTier { id="tasima_arabasi", name="Toplama Arabası", emoji="🚜", reqId="el_arabasi", cost=5200, capacity=12000, desc="Binilebilir ve sürüş sırasında hasat yapan dev araç!" },
        };

        public static readonly SkillDef[] SKILLS =
        {
            new SkillDef { id="one_hit", name="Tek Vuruş Hasat", desc="Ağaçtaki TÜM meyveleri (100 veya 500) tek vuruşta döker. Dolum: 200s.", maxLevel=1, baseCost=350, costMult=1f },
            new SkillDef { id="harvest", name="Hasat Gücü", desc="Her toplamada daldan +6 fazla meyve koparır.", maxLevel=10, baseCost=150, costMult=1.65f },
            new SkillDef { id="speed", name="Çevik Adımlar", desc="Yürüyüş ve sprint hızını %12 artırır.", maxLevel=8, baseCost=180, costMult=1.7f },
            new SkillDef { id="value", name="Usta Pazarlıkçı", desc="Pazarda satış değerini +%20 artırır.", maxLevel=10, baseCost=240, costMult=1.75f },
        };

        public static int GetGearCapacity(SaveData s)
        {
            for (int i = GEAR_TIERS.Length - 1; i >= 0; i--)
            {
                if (s.equippedGear == GEAR_TIERS[i].id) return GEAR_TIERS[i].capacity;
            }
            return 60;
        }

        public static int GetPickPower(SaveData s)
        {
            int gearBonus = s.equippedGear == "tasima_arabasi" ? 28 : s.equippedGear == "el_arabasi" ? 16 : s.equippedGear == "cuval" ? 9 : s.equippedGear == "kova" ? 5 : 2;
            return 3 + gearBonus + s.skillHarvest * 6;
        }

        public static float GetMoveSpeed(SaveData s) => 9.0f * (1f + s.skillSpeed * 0.12f);
        public static float GetSellMult(SaveData s) => 1f + s.skillValue * 0.20f;
        public static int GetSkillLevel(SaveData s, string id) => id == "one_hit" ? s.skillOneHit : id == "harvest" ? s.skillHarvest : id == "speed" ? s.skillSpeed : s.skillValue;
        public static int GetSkillCost(SkillDef def, int level) => Mathf.RoundToInt(def.baseCost * Mathf.Pow(def.costMult, level));

        public static string SavePath => Path.Combine(Application.persistentDataPath, "omf_unity_save.json");

        public static SaveData LoadSave()
        {
            try
            {
                if (File.Exists(SavePath))
                {
                    var d = JsonUtility.FromJson<SaveData>(File.ReadAllText(SavePath));
                    if (d != null) return d;
                }
            }
            catch (Exception e) { Debug.LogWarning("Save read fallback: " + e.Message); }
            return new SaveData();
        }

        public static void PersistSave(SaveData s)
        {
            try { File.WriteAllText(SavePath, JsonUtility.ToJson(s, true)); }
            catch (Exception e) { Debug.LogWarning("Save write failed: " + e.Message); }
        }
    }
}
