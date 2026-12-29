using System.Collections.Generic;
using UnityEngine;

namespace OneMillionFruit
{
    public class TreeRecord
    {
        public long key;
        public int gx, gz;
        public FruitKind kind;
        public Vector3 pos;
        public float scale;
        public float rotRad;
        public bool isGiant;
        public int maxFruits;
        public int remaining;
        public float shakeTimer;
        public float regrowAt;
    }

    /// <summary>
    /// High-FPS GPU-Instanced World Streamer for 3 colossal 120-degree orchards (~87.6M trees!):
    /// - Sliding 1120m high-res terrain mesh + 22km outer valley skirt
    /// - Detailed organic gnarled trees + wind-swaying botanical canopies within 175m
    /// - Real scanned 100 (normal) / 500 (giant) hanging fruits within 72m
    /// - Distant horizon forest canopy LOD up to 540m
    /// - Streaming dry-stone walls hugging the 29m base arc & 62km dividing avenues
    /// </summary>
    public class OrchardStreamer : MonoBehaviour
    {
        [Header("Terrain & Walls")]
        public Material terrainMat;
        public Material wallMat;
        public Mesh wallCubeMesh;

        [Header("Organic Tree Meshes")]
        public Mesh normalTrunkMesh;
        public Mesh normalCanopyMesh;
        public Mesh giantTrunkMesh;
        public Mesh giantCanopyMesh;
        public Mesh lodCanopyMesh;

        [Header("Tree Materials")]
        public Material barkMat;
        public Material appleCanopyMat;
        public Material pearCanopyMat;
        public Material orangeCanopyMat;
        public Material lodAppleMat;
        public Material lodPearMat;
        public Material lodOrangeMat;

        [Header("Real Photogrammetry Fruit Meshes & Mats")]
        public Mesh appleFruitMesh;
        public Material appleFruitMat;
        public float appleFruitScale = 1f;
        public Mesh pearFruitMesh;
        public Material pearFruitMat;
        public float pearFruitScale = 1f;
        public Mesh orangeFruitMesh;
        public Material orangeFruitMat;
        public float orangeFruitScale = 1f;

        public readonly List<TreeRecord> ActiveTrees = new List<TreeRecord>(1024);
        public int StreamedTreeCount { get; private set; }
        public int EstimatedTotalTrees { get; private set; }

        private readonly Dictionary<long, TreeRecord> persistentStates = new Dictionary<long, TreeRecord>();
        private readonly Dictionary<long, Vector3[]> fruitOffsetCache = new Dictionary<long, Vector3[]>();

        private const int MAX_PER_BATCH = 1023; // Unity RenderMeshInstanced hard cap
        private readonly List<Matrix4x4> nTrunks = new List<Matrix4x4>(960);
        private readonly List<Matrix4x4> gTrunks = new List<Matrix4x4>(256);
        private readonly List<Matrix4x4>[] nCanopies = { new List<Matrix4x4>(960), new List<Matrix4x4>(960), new List<Matrix4x4>(960) };
        private readonly List<Matrix4x4>[] gCanopies = { new List<Matrix4x4>(256), new List<Matrix4x4>(256), new List<Matrix4x4>(256) };
        private readonly List<Matrix4x4>[] lodCanopies = { new List<Matrix4x4>(1023), new List<Matrix4x4>(1023), new List<Matrix4x4>(1023) };
        private readonly List<Matrix4x4>[] fruitMats = { new List<Matrix4x4>(4400), new List<Matrix4x4>(4400), new List<Matrix4x4>(4400) };
        private readonly List<Matrix4x4> wallMats = new List<Matrix4x4>(520);
        private readonly Matrix4x4[] batchBuf = new Matrix4x4[MAX_PER_BATCH];

        private MeshFilter localTerrainMF;
        private MeshCollider localTerrainMC;
        private MeshFilter skirtMF;
        private Vector2Int lastTerrainSnap = new Vector2Int(int.MaxValue, int.MaxValue);
        private Vector2Int lastSkirtSnap = new Vector2Int(int.MaxValue, int.MaxValue);
        private Vector2Int lastTreeSnap = new Vector2Int(int.MaxValue, int.MaxValue);
        private Vector3 lastFruitSyncPos = new Vector3(1e9f, 0f, 1e9f);
        private bool fruitDirty = true;

        private void Awake()
        {
            double sectorArea = (Mathf.PI * (WorldConfig.ORCHARD_OUTER_R * (double)WorldConfig.ORCHARD_OUTER_R - WorldConfig.ORCHARD_INNER_R * (double)WorldConfig.ORCHARD_INNER_R) / 3.0)
                                - 2.0 * WorldConfig.ORCHARD_GAP_HALF * (WorldConfig.ORCHARD_OUTER_R - WorldConfig.ORCHARD_INNER_R);
            EstimatedTotalTrees = Mathf.RoundToInt((float)(3.0 * (sectorArea / (WorldConfig.CELL_SIZE * WorldConfig.CELL_SIZE)) * 0.94));

            var localGO = new GameObject("OMF_LocalTerrain");
            localGO.transform.SetParent(transform, false);
            int groundLayer = LayerMask.NameToLayer("Ground");
            if (groundLayer >= 0) localGO.layer = groundLayer;
            localTerrainMF = localGO.AddComponent<MeshFilter>();
            var lmr = localGO.AddComponent<MeshRenderer>();
            lmr.sharedMaterial = terrainMat;
            localTerrainMC = localGO.AddComponent<MeshCollider>();

            var skirtGO = new GameObject("OMF_HorizonSkirt");
            skirtGO.transform.SetParent(transform, false);
            skirtMF = skirtGO.AddComponent<MeshFilter>();
            var smr = skirtGO.AddComponent<MeshRenderer>();
            smr.sharedMaterial = terrainMat;
            smr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        }

        public void ResetAllTrees()
        {
            persistentStates.Clear();
            fruitOffsetCache.Clear();
            lastTreeSnap = new Vector2Int(int.MaxValue, int.MaxValue);
            fruitDirty = true;
        }

        public void MarkTreeChanged(TreeRecord t, float nowTime)
        {
            if (t == null) return;
            if (t.remaining >= t.maxFruits && t.shakeTimer <= 0f)
            {
                persistentStates.Remove(t.key);
                return;
            }
            if (t.remaining <= 0 && t.regrowAt <= 0f) t.regrowAt = nowTime + 26f;
            persistentStates[t.key] = t;
            fruitDirty = true;
        }

        public bool IsUnderCanopy(Vector3 pos)
        {
            for (int i = 0; i < ActiveTrees.Count; i++)
            {
                var t = ActiveTrees[i];
                float r = t.isGiant ? 5.8f : 3.2f;
                float dx = pos.x - t.pos.x;
                float dz = pos.z - t.pos.z;
                if (dx * dx + dz * dz < r * r) return true;
            }
            return false;
        }

        public TreeRecord FindBestTreeInRange(Vector3 pos, Vector3 lookDir, SaveData save, float range)
        {
            TreeRecord best = null;
            float bestScore = float.MaxValue;
            Vector2 fwd = new Vector2(lookDir.x, lookDir.z).normalized;
            for (int i = 0; i < ActiveTrees.Count; i++)
            {
                var t = ActiveTrees[i];
                if (t.remaining <= 0 || !save.IsUnlocked(t.kind)) continue;
                float dx = t.pos.x - pos.x;
                float dz = t.pos.z - pos.z;
                float dist = Mathf.Sqrt(dx * dx + dz * dz);
                float maxR = range + (t.isGiant ? 4.4f : 2.3f);
                if (dist > maxR) continue;
                float dot = dist > 0.01f ? (dx * fwd.x + dz * fwd.y) / dist : 1f;
                float score = dist - dot * 2.5f;
                if (score < bestScore) { bestScore = score; best = t; }
            }
            return best;
        }

        public void TickStream(Vector3 focusPos, float nowTime, float dt)
        {
            UpdateTerrains(focusPos.x, focusPos.z);

            var snap = new Vector2Int(Mathf.RoundToInt(focusPos.x / 18f) * 18, Mathf.RoundToInt(focusPos.z / 18f) * 18);
            if (snap != lastTreeSnap)
            {
                lastTreeSnap = snap;
                RebuildTreeBatches(snap.x, snap.y, nowTime);
                RebuildWalls(focusPos.x, focusPos.z);
                fruitDirty = true;
            }

            bool anyShake = false;
            for (int i = 0; i < ActiveTrees.Count; i++)
            {
                var t = ActiveTrees[i];
                if (t.shakeTimer > 0f)
                {
                    t.shakeTimer = Mathf.Max(0f, t.shakeTimer - dt * 1.6f);
                    anyShake = true;
                }
                if (t.remaining <= 0 && t.regrowAt > 0f && nowTime >= t.regrowAt)
                {
                    t.remaining = t.maxFruits;
                    t.regrowAt = 0f;
                    persistentStates.Remove(t.key);
                    fruitDirty = true;
                }
            }

            if (fruitDirty || anyShake || (focusPos - lastFruitSyncPos).sqrMagnitude > 16f)
            {
                SyncNearbyFruits(focusPos.x, focusPos.z);
                lastFruitSyncPos = focusPos;
                fruitDirty = false;
            }

            DrawAllInstanced();
        }

        private void UpdateTerrains(float px, float pz)
        {
            var sk = new Vector2Int(Mathf.RoundToInt(px / 1000f) * 1000, Mathf.RoundToInt(pz / 1000f) * 1000);
            if (sk != lastSkirtSnap)
            {
                lastSkirtSnap = sk;
                skirtMF.transform.position = new Vector3(sk.x, 0f, sk.y);
                var oldSk = skirtMF.sharedMesh;
                skirtMF.sharedMesh = BuildTerrainMesh(22000f, 72, sk.x, sk.y, -2.6f);
                if (oldSk != null) Destroy(oldSk);
            }

            var lc = new Vector2Int(Mathf.RoundToInt(px / 64f) * 64, Mathf.RoundToInt(pz / 64f) * 64);
            if (lc != lastTerrainSnap)
            {
                lastTerrainSnap = lc;
                localTerrainMF.transform.position = new Vector3(lc.x, 0f, lc.y);
                var oldLc = localTerrainMF.sharedMesh;
                var mesh = BuildTerrainMesh(1120f, 108, lc.x, lc.y, 0f);
                localTerrainMF.sharedMesh = mesh;
                localTerrainMC.sharedMesh = mesh;
                if (oldLc != null) Destroy(oldLc);
            }
        }

        private Mesh BuildTerrainMesh(float size, int segs, float cx, float cz, float yBias)
        {
            int stride = segs + 1;
            var verts = new Vector3[stride * stride];
            var uvs = new Vector2[stride * stride];
            var cols = new Color[stride * stride];
            var tris = new int[segs * segs * 6];
            float half = size * 0.5f;
            float step = size / segs;
            float uvOx = ((cx % 10f) + 10f) % 10f;
            float uvOz = ((cz % 10f) + 10f) % 10f;

            for (int iz = 0; iz <= segs; iz++)
            {
                for (int ix = 0; ix <= segs; ix++)
                {
                    int idx = iz * stride + ix;
                    float lx = -half + ix * step;
                    float lz = -half + iz * step;
                    float wx = lx + cx;
                    float wz = lz + cz;
                    float y = WorldConfig.GetTerrainHeight(wx, wz) + yBias;
                    verts[idx] = new Vector3(lx, y, lz);
                    uvs[idx] = new Vector2(lx + uvOx, lz + uvOz);

                    float n = Mathf.Sin(wx * 0.019f) * Mathf.Cos(wz * 0.019f) * 0.6f + Mathf.Sin((wx + wz) * 0.0085f + 0.7f) * 0.4f;
                    float pathW = WorldConfig.GetPathBlend(wx, wz, n);
                    float distPond = Mathf.Sqrt((wx - WorldConfig.POND_POS.x) * (wx - WorldConfig.POND_POS.x) + (wz - WorldConfig.POND_POS.y) * (wz - WorldConfig.POND_POS.y));
                    float shoreW = 1f - WorldConfig.Smoothstep(WorldConfig.POND_RADIUS - 3f, WorldConfig.POND_RADIUS + 16f, distPond + n * 3f);

                    Color c = new Color(0.56f + n * 0.08f, 0.70f + n * 0.08f, 0.36f + n * 0.05f, pathW);
                    c = Color.Lerp(c, new Color(0.65f, 0.56f, 0.40f, pathW), shoreW);
                    float hillW = WorldConfig.Smoothstep(WorldConfig.PLAY_RADIUS - 120f, WorldConfig.PLAY_RADIUS + 340f, Mathf.Sqrt(wx * wx + wz * wz));
                    c = Color.Lerp(c, new Color(0.46f, 0.52f, 0.39f, 0f), hillW);
                    cols[idx] = c;
                }
            }

            int ti = 0;
            for (int iz = 0; iz < segs; iz++)
            {
                for (int ix = 0; ix < segs; ix++)
                {
                    int a = iz * stride + ix;
                    int b = a + stride;
                    tris[ti++] = a; tris[ti++] = b; tris[ti++] = a + 1;
                    tris[ti++] = a + 1; tris[ti++] = b; tris[ti++] = b + 1;
                }
            }

            var mesh = new Mesh { indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 };
            mesh.vertices = verts;
            mesh.uv = uvs;
            mesh.colors = cols;
            mesh.triangles = tris;
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }

        private void RebuildTreeBatches(float sx, float sz, float nowTime)
        {
            ActiveTrees.Clear();
            nTrunks.Clear(); gTrunks.Clear();
            for (int i = 0; i < 3; i++) { nCanopies[i].Clear(); gCanopies[i].Clear(); lodCanopies[i].Clear(); }

            float cs = WorldConfig.CELL_SIZE;
            int gx0 = Mathf.FloorToInt((sx - WorldConfig.TREE_STREAM_RADIUS) / cs);
            int gx1 = Mathf.CeilToInt((sx + WorldConfig.TREE_STREAM_RADIUS) / cs);
            int gz0 = Mathf.FloorToInt((sz - WorldConfig.TREE_STREAM_RADIUS) / cs);
            int gz1 = Mathf.CeilToInt((sz + WorldConfig.TREE_STREAM_RADIUS) / cs);
            float rSq = WorldConfig.TREE_STREAM_RADIUS * WorldConfig.TREE_STREAM_RADIUS;

            for (int gx = gx0; gx <= gx1; gx++)
            {
                for (int gz = gz0; gz <= gz1; gz++)
                {
                    if (ActiveTrees.Count >= 960) break;
                    float tx = gx * cs + (WorldConfig.Hash2D(gx, gz, 1) - 0.5f) * 3.8f;
                    float tz = gz * cs + (WorldConfig.Hash2D(gx, gz, 2) - 0.5f) * 3.8f;
                    float dx = tx - sx;
                    float dz = tz - sz;
                    if (dx * dx + dz * dz > rSq) continue;

                    bool isGiant = WorldConfig.Hash2D(gx, gz, 3) < 0.13f;
                    int oi = WorldConfig.OrchardIndexAt(tx, tz, isGiant ? 4.2f : 1.5f);
                    if (oi < 0) continue;
                    if (Mathf.Sqrt(tx * tx + tz * tz) < 31f) continue;
                    if (Vector2.Distance(new Vector2(tx, tz), WorldConfig.COTTAGE_L) < 9.5f ||
                        Vector2.Distance(new Vector2(tx, tz), WorldConfig.COTTAGE_R) < 9.5f) continue;
                    if (WorldConfig.IsOnPath(tx, tz, isGiant ? 2.6f : 0.8f)) continue;

                    long key = WorldConfig.PackCellKey(gx, gz);
                    float ty = WorldConfig.GetTerrainHeight(tx, tz);
                    float scale = isGiant ? 0.96f + WorldConfig.Hash2D(gx, gz, 4) * 0.22f : 0.92f + WorldConfig.Hash2D(gx, gz, 4) * 0.24f;
                    float rotDeg = WorldConfig.Hash2D(gx, gz, 5) * 360f;
                    int maxF = isGiant ? 500 : 100;

                    if (!persistentStates.TryGetValue(key, out var rec))
                    {
                        rec = new TreeRecord
                        {
                            key = key, gx = gx, gz = gz, kind = (FruitKind)oi,
                            pos = new Vector3(tx, ty, tz), scale = scale, rotRad = rotDeg * Mathf.Deg2Rad,
                            isGiant = isGiant, maxFruits = maxF, remaining = maxF
                        };
                    }
                    else
                    {
                        if (rec.remaining <= 0 && rec.regrowAt > 0f && nowTime >= rec.regrowAt)
                        {
                            rec.remaining = maxF;
                            rec.regrowAt = 0f;
                            persistentStates.Remove(key);
                        }
                        rec.pos = new Vector3(tx, ty, tz);
                    }
                    ActiveTrees.Add(rec);

                    Matrix4x4 mat = Matrix4x4.TRS(rec.pos, Quaternion.Euler(0f, rotDeg, 0f), Vector3.one * scale);
                    if (isGiant) { gTrunks.Add(mat); gCanopies[oi].Add(mat); }
                    else { nTrunks.Add(mat); nCanopies[oi].Add(mat); }
                }
            }

            // Distant Horizon Forest Canopy Ring (175m -> 540m)
            float lodStep = cs * 2f;
            int lx0 = Mathf.FloorToInt((sx - WorldConfig.LOD_STREAM_RADIUS) / lodStep);
            int lx1 = Mathf.CeilToInt((sx + WorldConfig.LOD_STREAM_RADIUS) / lodStep);
            int lz0 = Mathf.FloorToInt((sz - WorldConfig.LOD_STREAM_RADIUS) / lodStep);
            int lz1 = Mathf.CeilToInt((sz + WorldConfig.LOD_STREAM_RADIUS) / lodStep);
            float inSq = (WorldConfig.TREE_STREAM_RADIUS - 14f) * (WorldConfig.TREE_STREAM_RADIUS - 14f);
            float outSq = WorldConfig.LOD_STREAM_RADIUS * WorldConfig.LOD_STREAM_RADIUS;

            for (int lx = lx0; lx <= lx1; lx++)
            {
                for (int lz = lz0; lz <= lz1; lz++)
                {
                    float cx = lx * lodStep + (WorldConfig.Hash2D(lx, lz, 91) - 0.5f) * 6f;
                    float cz = lz * lodStep + (WorldConfig.Hash2D(lx, lz, 92) - 0.5f) * 6f;
                    float dSq = (cx - sx) * (cx - sx) + (cz - sz) * (cz - sz);
                    if (dSq < inSq || dSq > outSq) continue;
                    int oi = WorldConfig.OrchardIndexAt(cx, cz, 2f);
                    if (oi < 0 || WorldConfig.IsOnPath(cx, cz, 4f) || lodCanopies[oi].Count >= MAX_PER_BATCH) continue;
                    float cy = WorldConfig.GetTerrainHeight(cx, cz);
                    float s = 6.2f + WorldConfig.Hash2D(lx, lz, 93) * 3.8f;
                    lodCanopies[oi].Add(Matrix4x4.TRS(new Vector3(cx, cy + s * 0.65f + 1.5f, cz), Quaternion.Euler(0f, WorldConfig.Hash2D(lx, lz, 94) * 180f, 0f), new Vector3(s * 1.15f, s * 0.72f, s * 1.15f)));
                }
            }

            StreamedTreeCount = ActiveTrees.Count;
        }

        private void RebuildWalls(float px, float pz)
        {
            wallMats.Clear();
            if (Mathf.Sqrt(px * px + pz * pz) < 460f)
            {
                const int segs = 30;
                for (int i = 0; i < segs; i++)
                {
                    float a = (i / (float)segs) * Mathf.PI * 2f;
                    float wx = Mathf.Cos(a) * WorldConfig.ORCHARD_INNER_R;
                    float wz = Mathf.Sin(a) * WorldConfig.ORCHARD_INNER_R;
                    bool onRoad = false;
                    for (int r = 0; r < 6; r++)
                        if (WorldConfig.DistToSegment(wx, wz, WorldConfig.ROAD_SEGMENTS[r]) < 6.4f) { onRoad = true; break; }
                    if (onRoad) continue;
                    float wy = WorldConfig.GetTerrainHeight(wx, wz) + 0.56f;
                    wallMats.Add(Matrix4x4.TRS(new Vector3(wx, wy, wz), Quaternion.Euler(0f, -a * Mathf.Rad2Deg + 90f, 0f), new Vector3(6.3f, 1.25f, 0.72f)));
                }
            }

            for (int r = 0; r < WorldConfig.DIVIDER_ANGLES.Length; r++)
            {
                float ang = WorldConfig.DIVIDER_ANGLES[r];
                float dx = Mathf.Cos(ang), dz = Mathf.Sin(ang);
                float tProj = px * dx + pz * dz;
                float perp = Mathf.Abs(-px * dz + pz * dx);
                if (perp > 420f || tProj < WorldConfig.ORCHARD_INNER_R - 260f || tProj > WorldConfig.ORCHARD_OUTER_R + 260f) continue;
                float nx = -dz, nz = dx;
                float yaw = Mathf.Atan2(-dz, dx) * Mathf.Rad2Deg;
                float tStart = Mathf.Max(WorldConfig.ORCHARD_INNER_R + 6f, Mathf.Floor((tProj - 240f) / 10f) * 10f);
                float tEnd = Mathf.Min(WorldConfig.ORCHARD_OUTER_R - 4f, tProj + 240f);
                for (float t = tStart; t <= tEnd && wallMats.Count < 520; t += 10f)
                {
                    if (Mathf.Abs(t - WorldConfig.RING_R) < 12f) continue;
                    foreach (int side in new[] { -1, 1 })
                    {
                        float wx = dx * t + nx * side * WorldConfig.ORCHARD_GAP_HALF;
                        float wz = dz * t + nz * side * WorldConfig.ORCHARD_GAP_HALF;
                        if (Vector2.Distance(new Vector2(wx, wz), WorldConfig.POND_POS) < WorldConfig.POND_RADIUS + 18f) continue;
                        wallMats.Add(Matrix4x4.TRS(new Vector3(wx, WorldConfig.GetTerrainHeight(wx, wz) + 0.56f, wz), Quaternion.Euler(0f, yaw, 0f), new Vector3(10.2f, 1.25f, 0.72f)));
                    }
                }
            }
        }

        private Vector3[] GetFruitOffsets(TreeRecord t)
        {
            if (fruitOffsetCache.TryGetValue(t.key, out var arr)) return arr;
            arr = new Vector3[t.maxFruits];
            const float goldenAngle = 2.39996323f;
            float baseSc = t.isGiant ? 1.78f * t.scale : t.scale;
            for (int f = 0; f < t.maxFruits; f++)
            {
                float u = (f + 0.5f) / t.maxFruits;
                float phi = Mathf.Acos(1f - 1.52f * u);
                float theta = f * goldenAngle + t.rotRad;
                float rJ = WorldConfig.Hash2D(t.gx, t.gz, 10 + (f % 17)) - 0.5f;
                float yJ = WorldConfig.Hash2D(t.gx, t.gz, 30 + (f % 13)) - 0.5f;
                float shellR = (2.15f + (f % 5) * 0.24f + rJ * 0.35f) * baseSc;
                float fx = Mathf.Sin(phi) * Mathf.Cos(theta) * shellR;
                float fy = Mathf.Max(1.85f, (4.35f + Mathf.Cos(phi) * 1.48f + yJ * 0.28f) * baseSc);
                float fz = Mathf.Sin(phi) * Mathf.Sin(theta) * shellR;
                arr[f] = new Vector3(fx, fy, fz);
            }
            if (fruitOffsetCache.Count > 140) fruitOffsetCache.Clear();
            fruitOffsetCache[t.key] = arr;
            return arr;
        }

        private void SyncNearbyFruits(float px, float pz)
        {
            for (int i = 0; i < 3; i++) fruitMats[i].Clear();
            for (int i = 0; i < ActiveTrees.Count; i++)
            {
                var t = ActiveTrees[i];
                if (t.remaining <= 0) continue;
                float dx = t.pos.x - px, dz = t.pos.z - pz;
                if (dx * dx + dz * dz > WorldConfig.FRUIT_STREAM_RADIUS * WorldConfig.FRUIT_STREAM_RADIUS) continue;
                int oi = (int)t.kind;
                var list = fruitMats[oi];
                var offsets = GetFruitOffsets(t);
                float shakeX = t.shakeTimer > 0f ? Mathf.Sin(t.shakeTimer * 32f) * 0.14f * t.shakeTimer : 0f;
                float fNorm = oi == 0 ? appleFruitScale : oi == 1 ? pearFruitScale : orangeFruitScale;
                Vector3 sc = Vector3.one * (fNorm * (t.isGiant ? 1.15f : 1.0f));
                for (int f = 0; f < t.remaining && list.Count < 4400; f++)
                {
                    Vector3 wp = t.pos + offsets[f];
                    wp.x += shakeX;
                    list.Add(Matrix4x4.TRS(wp, Quaternion.Euler(0f, f * 41f, 0f), sc));
                }
            }
        }

        private void DrawBatches(Mesh mesh, Material mat, List<Matrix4x4> list, bool castShadows = true)
        {
            if (mesh == null || mat == null || list.Count == 0) return;
            var rp = new RenderParams(mat)
            {
                shadowCastingMode = castShadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off,
                receiveShadows = true
            };
            for (int i = 0; i < list.Count; i += MAX_PER_BATCH)
            {
                int n = Mathf.Min(MAX_PER_BATCH, list.Count - i);
                list.CopyTo(i, batchBuf, 0, n);
                Graphics.RenderMeshInstanced(rp, mesh, 0, batchBuf, n, 0);
            }
        }

        private void DrawAllInstanced()
        {
            DrawBatches(normalTrunkMesh, barkMat, nTrunks, true);
            DrawBatches(giantTrunkMesh, barkMat, gTrunks, true);
            Material[] cMats = { appleCanopyMat, pearCanopyMat, orangeCanopyMat };
            Material[] lMats = { lodAppleMat, lodPearMat, lodOrangeMat };
            Mesh[] fMeshes = { appleFruitMesh, pearFruitMesh, orangeFruitMesh };
            Material[] fMats = { appleFruitMat, pearFruitMat, orangeFruitMat };
            for (int i = 0; i < 3; i++)
            {
                DrawBatches(normalCanopyMesh, cMats[i], nCanopies[i], true);
                DrawBatches(giantCanopyMesh, cMats[i], gCanopies[i], true);
                DrawBatches(lodCanopyMesh, lMats[i], lodCanopies[i], false);
                DrawBatches(fMeshes[i], fMats[i], fruitMats[i], false);
            }
            DrawBatches(wallCubeMesh, wallMat, wallMats, true);
        }
    }
}
