using System;
using UnityEngine;

namespace OneMillionFruit
{
    [Serializable]
    public struct OrchardDef
    {
        public string id;
        public string displayName;
        public float centerAng;
        public float halfSpan;
        public float innerR;
        public float outerR;
        public float gapHalf;
        public Color accent;
    }

    public struct RoadSegment
    {
        public Vector2 a;
        public Vector2 b;
        public RoadSegment(float ax, float az, float bx, float bz)
        {
            a = new Vector2(ax, az);
            b = new Vector2(bx, bz);
        }
    }

    /// <summary>
    /// Single source of truth for One Million Fruit's 136 km x 136 km valley estate:
    /// 3 stage-gated 120-degree sector orchards hugging the 29m cobblestone plaza (5m past curb!).
    /// Each orchard ≈ 4,076 km² (500x v9.0, 250,000x original), ~87.6M deterministic trees total.
    /// </summary>
    public static class WorldConfig
    {
        public const float WORLD_SIZE = 136000f;
        public const float PLAY_RADIUS = 62800f;

        public const float ORCHARD_INNER_R = 29f;
        public const float ORCHARD_OUTER_R = 62400f;
        public const float ORCHARD_GAP_HALF = 11.5f;
        public const float RING_R = 580f;
        public const int RING_SEGS = 12;

        public const float CELL_SIZE = 11.45f;
        public const float TREE_STREAM_RADIUS = 175f;
        public const float LOD_STREAM_RADIUS = 540f;
        public const float FRUIT_STREAM_RADIUS = 72f;
        public const int MILLION_GOAL = 1_000_000;

        public static readonly Vector3 MARKET_POS = new Vector3(-14.5f, 0f, -9.5f);
        public static readonly Vector3 WORKSHOP_POS = new Vector3(14.5f, 0f, -9.5f);
        public static readonly Vector3 FOUNTAIN_POS = new Vector3(0f, 0f, 5.5f);
        public static readonly Vector3 VEHICLE_SPAWN = new Vector3(9.5f, 0f, 6.2f);
        public static readonly Vector3 PLAYER_SPAWN = new Vector3(0f, 0f, 14f);
        public static readonly Vector2 COTTAGE_L = new Vector2(-11f, 20.5f);
        public static readonly Vector2 COTTAGE_R = new Vector2(11f, 20.5f);
        public static readonly Vector2 WINDMILL_POS = new Vector2(-110f, -220f);
        public static readonly Vector2 POND_POS = new Vector2(0f, 240f);
        public const float POND_RADIUS = 62f;
        public const float WATER_LEVEL = -0.38f;

        public static readonly float[] DIVIDER_ANGLES =
        {
            -5f * Mathf.PI / 6f,
            -Mathf.PI / 6f,
            Mathf.PI / 2f
        };

        public static readonly OrchardDef[] ORCHARDS =
        {
            new OrchardDef
            {
                id = "apple",
                displayName = "Elma Bahçesi",
                centerAng = 5f * Mathf.PI / 6f,
                halfSpan = Mathf.PI / 3f,
                innerR = ORCHARD_INNER_R,
                outerR = ORCHARD_OUTER_R,
                gapHalf = ORCHARD_GAP_HALF,
                accent = new Color(0.66f, 0.16f, 0.15f)
            },
            new OrchardDef
            {
                id = "pear",
                displayName = "Armut Bahçesi",
                centerAng = -Mathf.PI / 2f,
                halfSpan = Mathf.PI / 3f,
                innerR = ORCHARD_INNER_R,
                outerR = ORCHARD_OUTER_R,
                gapHalf = ORCHARD_GAP_HALF,
                accent = new Color(0.49f, 0.59f, 0.20f)
            },
            new OrchardDef
            {
                id = "orange",
                displayName = "Portakal Bahçesi",
                centerAng = Mathf.PI / 6f,
                halfSpan = Mathf.PI / 3f,
                innerR = ORCHARD_INNER_R,
                outerR = ORCHARD_OUTER_R,
                gapHalf = ORCHARD_GAP_HALF,
                accent = new Color(0.84f, 0.41f, 0.10f)
            }
        };

        public static readonly RoadSegment[] ROAD_SEGMENTS = BuildRoads();

        private static RoadSegment[] BuildRoads()
        {
            var list = new System.Collections.Generic.List<RoadSegment>
            {
                new RoadSegment(0, 0, Mathf.Cos(5f * Mathf.PI / 6f) * 62000f, Mathf.Sin(5f * Mathf.PI / 6f) * 62000f),
                new RoadSegment(0, 0, 0, -62000f),
                new RoadSegment(0, 0, Mathf.Cos(Mathf.PI / 6f) * 62000f, Mathf.Sin(Mathf.PI / 6f) * 62000f),
                new RoadSegment(0, 0, Mathf.Cos(-5f * Mathf.PI / 6f) * 62000f, Mathf.Sin(-5f * Mathf.PI / 6f) * 62000f),
                new RoadSegment(0, 0, Mathf.Cos(-Mathf.PI / 6f) * 62000f, Mathf.Sin(-Mathf.PI / 6f) * 62000f),
                new RoadSegment(0, 6f, 0, POND_POS.y - POND_RADIUS + 4f),
                new RoadSegment(0, POND_POS.y + POND_RADIUS + 12f, 0, 62000f)
            };
            for (int i = 0; i < RING_SEGS; i++)
            {
                float a0 = (i / (float)RING_SEGS) * Mathf.PI * 2f;
                float a1 = ((i + 1) / (float)RING_SEGS) * Mathf.PI * 2f;
                list.Add(new RoadSegment(Mathf.Cos(a0) * RING_R, Mathf.Sin(a0) * RING_R, Mathf.Cos(a1) * RING_R, Mathf.Sin(a1) * RING_R));
            }
            return list.ToArray();
        }

        public static float Hash2D(int ix, int iz, int salt = 0)
        {
            unchecked
            {
                int h = ix * 374761393 + iz * 668265263 + salt * unchecked((int)2246822519u);
                h = (h ^ (int)((uint)h >> 13)) * 1274126177;
                h = h ^ (int)((uint)h >> 16);
                return (uint)h / 4294967296f;
            }
        }

        public static long PackCellKey(int gx, int gz) => ((long)gx << 32) ^ (uint)gz;

        public static float Smoothstep(float e0, float e1, float x)
        {
            float t = Mathf.Clamp01((x - e0) / (e1 - e0));
            return t * t * (3f - 2f * t);
        }

        public static float AngleDiff(float a, float b)
        {
            float d = a - b;
            while (d > Mathf.PI) d -= Mathf.PI * 2f;
            while (d < -Mathf.PI) d += Mathf.PI * 2f;
            return d;
        }

        public static float DistToSegment(float x, float z, in RoadSegment seg)
        {
            float vx = seg.b.x - seg.a.x;
            float vz = seg.b.y - seg.a.y;
            float wx = x - seg.a.x;
            float wz = z - seg.a.y;
            float lenSq = vx * vx + vz * vz;
            float t = lenSq > 1e-4f ? Mathf.Clamp01((wx * vx + wz * vz) / lenSq) : 0f;
            float dx = x - (seg.a.x + t * vx);
            float dz = z - (seg.a.y + t * vz);
            return Mathf.Sqrt(dx * dx + dz * dz);
        }

        public static bool IsOnPath(float x, float z, float pad = 0f)
        {
            if (Mathf.Sqrt(x * x + z * z) < 25f + pad) return true;
            float limit = 5.6f + pad;
            for (int i = 0; i < ROAD_SEGMENTS.Length; i++)
            {
                if (DistToSegment(x, z, ROAD_SEGMENTS[i]) < limit) return true;
            }
            return false;
        }

        public static float GetPathBlend(float x, float z, float noise = 0f)
        {
            float minD = Mathf.Max(0f, Mathf.Sqrt(x * x + z * z) - 27f);
            for (int i = 0; i < ROAD_SEGMENTS.Length; i++)
            {
                float d = DistToSegment(x, z, ROAD_SEGMENTS[i]) - 6f;
                if (d < minD) minD = d;
            }
            return 1f - Smoothstep(-0.8f, 7.6f, minD + noise * 2.8f);
        }

        public static float GetTerrainHeight(float x, float z)
        {
            float distCenter = Mathf.Sqrt(x * x + z * z);
            float plazaBlend = Smoothstep(26f, 52f, distCenter);

            float h =
                Mathf.Sin(x * 0.0042f) * Mathf.Cos(z * 0.004f) * 10.5f +
                Mathf.Sin(x * 0.0115f + 0.8f) * Mathf.Sin(z * 0.0108f - 0.5f) * 3.6f +
                Mathf.Cos(x * 0.027f - 0.4f) * Mathf.Sin(z * 0.025f + 0.3f) * 0.85f;
            h *= plazaBlend;

            float roadFlat = 1f;
            for (int i = 0; i < ROAD_SEGMENTS.Length; i++)
            {
                float d = DistToSegment(x, z, ROAD_SEGMENTS[i]);
                if (d < 20f)
                {
                    float f = Smoothstep(6.2f, 20f, d) * 0.72f + 0.28f;
                    if (f < roadFlat) roadFlat = f;
                }
            }
            h *= roadFlat;

            float distPond = Mathf.Sqrt((x - POND_POS.x) * (x - POND_POS.x) + (z - POND_POS.y) * (z - POND_POS.y));
            if (distPond < POND_RADIUS + 34f)
            {
                float t = 1f - Smoothstep(POND_RADIUS - 10f, POND_RADIUS + 30f, distPond);
                h = h * (1f - t) - 3.6f * t;
            }

            if (distCenter > PLAY_RADIUS - 260f)
            {
                float rimT = Smoothstep(PLAY_RADIUS - 260f, PLAY_RADIUS + 1800f, distCenter);
                float ang = Mathf.Atan2(z, x);
                float ridge = 0.72f + 0.24f * Mathf.Sin(ang * 5f + 0.5f) + 0.16f * Mathf.Sin(ang * 9f - 0.8f) + 0.12f * Mathf.Cos(ang * 13f + 0.3f);
                h = h * (1f - rimT * 0.35f) + rimT * 420f * ridge;
            }
            return h;
        }

        public static Vector3 GetTerrainNormal(float x, float z)
        {
            float hx = GetTerrainHeight(x + 0.5f, z) - GetTerrainHeight(x - 0.5f, z);
            float hz = GetTerrainHeight(x, z + 0.5f) - GetTerrainHeight(x, z - 0.5f);
            return new Vector3(-hx, 1f, -hz).normalized;
        }

        public static float OrchardSignedMargin(in OrchardDef o, float x, float z)
        {
            float r = Mathf.Sqrt(x * x + z * z);
            float dInner = r - o.innerR;
            float dOuter = o.outerR - r;
            float ad = Mathf.Abs(AngleDiff(Mathf.Atan2(z, x), o.centerAng));
            float dSide = ad <= o.halfSpan
                ? r * Mathf.Sin(o.halfSpan - ad) - o.gapHalf
                : -r * Mathf.Sin(Mathf.Min(Mathf.PI * 0.5f, ad - o.halfSpan)) - o.gapHalf;
            float dPond = Mathf.Sqrt((x - POND_POS.x) * (x - POND_POS.x) + (z - POND_POS.y) * (z - POND_POS.y)) - (POND_RADIUS + 18f);
            return Mathf.Min(Mathf.Min(dInner, dOuter), Mathf.Min(dSide, dPond));
        }

        public static int OrchardIndexAt(float x, float z, float margin = 1.5f)
        {
            for (int i = 0; i < ORCHARDS.Length; i++)
            {
                if (OrchardSignedMargin(ORCHARDS[i], x, z) > margin) return i;
            }
            return -1;
        }

        public static void PushOutOfOrchard(in OrchardDef o, ref Vector3 pos, float pad = 1.6f)
        {
            float r = Mathf.Sqrt(pos.x * pos.x + pos.z * pos.z);
            float dAng = AngleDiff(Mathf.Atan2(pos.z, pos.x), o.centerAng);
            float ad = Mathf.Abs(dAng);
            if (r < o.innerR - pad || r > o.outerR + pad) return;
            float dInner = r - (o.innerR - pad);
            float dOuter = (o.outerR + pad) - r;
            float dSide = ad <= o.halfSpan
                ? r * Mathf.Sin(o.halfSpan - ad) - (o.gapHalf - pad)
                : -r * Mathf.Sin(Mathf.Min(Mathf.PI * 0.5f, ad - o.halfSpan)) - (o.gapHalf - pad);
            if (dInner <= 0f || dOuter <= 0f || dSide <= 0f) return;

            if (dInner <= dSide && dInner <= dOuter)
            {
                float k = Mathf.Max(0.01f, o.innerR - pad) / Mathf.Max(0.01f, r);
                pos.x *= k;
                pos.z *= k;
            }
            else if (dOuter <= dSide)
            {
                float k = (o.outerR + pad) / Mathf.Max(0.01f, r);
                pos.x *= k;
                pos.z *= k;
            }
            else
            {
                float sideAng = o.centerAng + (dAng >= 0f ? o.halfSpan : -o.halfSpan);
                float dx = Mathf.Cos(sideAng);
                float dz = Mathf.Sin(sideAng);
                float nx = dAng >= 0f ? -dz : dz;
                float nz = dAng >= 0f ? dx : -dx;
                pos.x += nx * dSide;
                pos.z += nz * dSide;
            }
        }

        public static string GetZoneName(float x, float z)
        {
            if (Mathf.Sqrt(x * x + z * z) < 34f) return "Köy Meydanı";
            if (Mathf.Sqrt((x - POND_POS.x) * (x - POND_POS.x) + (z - POND_POS.y) * (z - POND_POS.y)) < POND_RADIUS + 20f) return "Göl Kenarı";
            for (int i = 0; i < ORCHARDS.Length; i++)
            {
                if (OrchardSignedMargin(ORCHARDS[i], x, z) >= -2f) return ORCHARDS[i].displayName;
            }
            return "Vadi Yolu";
        }
    }
}
