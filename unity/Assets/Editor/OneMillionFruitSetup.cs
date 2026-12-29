#if UNITY_EDITOR
using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;
using Object = UnityEngine.Object;
using Random = UnityEngine.Random;

namespace OneMillionFruit.Editor
{
    /// <summary>
    /// Zero-Click Unity 6 URP Scene & Build Automation!
    /// Opens automatically on first project load via [InitializeOnLoad] and builds:
    ///   - Active Input Handling = Both (WASD/Mouse + Mobile Touch)
    ///   - URP Pipeline + HDR + 4x MSAA + 4-Cascade Shadows + ScreenSpaceAmbientOcclusion (SSAO)
    ///   - ACES Filmic + Bloom + Split Toning + Vignette + Film Grain Volume
    ///   - 2K Sunset HDRI Skybox + ReflectionProbe + 17 PBR CC0 FBX models (auto URP + grounded)
    ///   - 3 colossal 120° sector orchards (~87.6M GPU-instanced trees) + Rigidbody fruit physics
    /// Also exposes batch-mode build methods for Windows (.exe) and Android (.apk)!
    /// </summary>
    [InitializeOnLoad]
    public static class OneMillionFruitSetup
    {
        private const string ART = "Assets/Art";
        private const string MAT_DIR = "Assets/Materials";
        private const string SET_DIR = "Assets/Settings";
        private const string SCENE_PATH = "Assets/Scenes/OneMillionFruit.unity";
        private const string AUTOBUILD_KEY = "OMF_AutoBuildAttempted_v12";

        static OneMillionFruitSetup()
        {
            if (Application.isBatchMode) return;
            if (SessionState.GetBool(AUTOBUILD_KEY, false)) return;
            if (File.Exists(SCENE_PATH)) return;
            SessionState.SetBool(AUTOBUILD_KEY, true);
            EditorApplication.delayCall += () =>
            {
                if (!File.Exists(SCENE_PATH))
                {
                    Debug.Log("[One Million Fruit] İlk açılış algılandı — tüm Unity 6 URP sahnesi ve SSAO otomatik kuruluyor...");
                    BuildCompleteGameInternal(showDialog: false);
                }
            };
        }

        [MenuItem("One Million Fruit/Build Complete Game (URP)")]
        public static void BuildCompleteGame() => BuildCompleteGameInternal(showDialog: !Application.isBatchMode);

        public static void BuildCompleteGameBatch() => BuildCompleteGameInternal(showDialog: false);

        [MenuItem("One Million Fruit/Build Windows (.exe)")]
        public static void BuildWindowsExe()
        {
            if (!File.Exists(SCENE_PATH)) BuildCompleteGameInternal(showDialog: false);
            EnsureDir("Builds/Windows");
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { SCENE_PATH },
                locationPathName = "Builds/Windows/OneMillionFruit.exe",
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.None
            };
            var report = BuildPipeline.BuildPlayer(opts);
            Debug.Log("[One Million Fruit] Windows build sonucu: " + report.summary.result);
            if (!Application.isBatchMode)
                EditorUtility.DisplayDialog("Windows Build", "Sonuç: " + report.summary.result + "\nKonum: Builds/Windows/OneMillionFruit.exe", "Tamam");
        }

        [MenuItem("One Million Fruit/Build Android (.apk)")]
        public static void BuildAndroidApk()
        {
            if (!File.Exists(SCENE_PATH)) BuildCompleteGameInternal(showDialog: false);
            EnsureDir("Builds/Android");
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { SCENE_PATH },
                locationPathName = "Builds/Android/OneMillionFruit.apk",
                target = BuildTarget.Android,
                options = BuildOptions.None
            };
            var report = BuildPipeline.BuildPlayer(opts);
            Debug.Log("[One Million Fruit] Android build sonucu: " + report.summary.result);
            if (!Application.isBatchMode)
                EditorUtility.DisplayDialog("Android Build", "Sonuç: " + report.summary.result + "\nKonum: Builds/Android/OneMillionFruit.apk", "Tamam");
        }

        private static void BuildCompleteGameInternal(bool showDialog)
        {
            EnsureDir(MAT_DIR);
            EnsureDir(SET_DIR);
            EnsureDir("Assets/Scenes");

            ConfigureProjectSettings();
            ConfigureImporters();
            AssetDatabase.Refresh();

            var urpAsset = CreateURPAssets();
            var volProfile = CreateVolumeProfile();
            var mats = CreateAllMaterials();

            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            BuildSceneContents(urpAsset, volProfile, mats);

            EditorSceneManager.SaveScene(scene, SCENE_PATH);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(SCENE_PATH, true) };
            AssetDatabase.SaveAssets();

            Debug.Log("[One Million Fruit] Unity 6 URP sahnesi, SSAO, ACES Volume ve 17 CC0 FBX otomatik kuruldu!");

            if (showDialog)
            {
                EditorUtility.DisplayDialog(
                    "One Million Fruit — Hazır!",
                    "Unity 6 URP sahnesi ve SSAO otomatik kuruldu!\n\n" +
                    "• Active Input Handling: Both (PC + Mobil)\n" +
                    "• URP + Otomatik SSAO + ACES Filmic + Bloom + Split Toning\n" +
                    "• Gerçek 2K Sunset HDRI Skybox & ReflectionProbe\n" +
                    "• 17 gerçek CC0 Poly Haven .fbx model & 9 PBR doku seti\n" +
                    "• 3 dev 120° sektör bahçe (29m base kenarı, ~87.6M ağaç)\n" +
                    "• Gerçek Rigidbody meyve sekme/yuvarlanma fiziği\n\n" +
                    "Şimdi üstteki ▶ Play tuşuna basıp oynayabilirsiniz!",
                    "Harika!");
            }
        }

        private static void ConfigureProjectSettings()
        {
            try
            {
                PlayerSettings.companyName = "OneMillionFruit";
                PlayerSettings.productName = "One Million Fruit";
                var assets = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
                if (assets != null && assets.Length > 0)
                {
                    var so = new SerializedObject(assets[0]);
                    var prop = so.FindProperty("activeInputHandler");
                    if (prop != null && prop.intValue != 2)
                    {
                        prop.intValue = 2; // Both (Legacy Input Manager + Input System)
                        so.ApplyModifiedPropertiesWithoutUndo();
                    }
                }
            }
            catch (Exception e) { Debug.LogWarning("[One Million Fruit] ProjectSettings otomatik ayarı atlandı: " + e.Message); }
        }

        private static void EnsureDir(string p)
        {
            if (!Directory.Exists(p)) Directory.CreateDirectory(p);
        }

        private static void ConfigureImporters()
        {
            // Configure 2K HDR skybox
            var hdrImp = AssetImporter.GetAtPath($"{ART}/HDR/rosendal_park_sunset_2k.hdr") as TextureImporter;
            if (hdrImp != null)
            {
                hdrImp.textureShape = TextureImporterShape.Texture2D;
                hdrImp.sRGBTexture = false;
                hdrImp.npotScale = TextureImporterNPOTScale.None;
                hdrImp.maxTextureSize = 2048;
                hdrImp.SaveAndReimport();
            }

            // Configure PBR textures (NormalMap / sRGB / Alpha cutouts) across Art/Textures & Art/Models
            foreach (var guid in AssetDatabase.FindAssets("t:Texture2D", new[] { $"{ART}/Textures", $"{ART}/Models" }))
            {
                string path = AssetDatabase.GUIDToAssetPath(guid);
                var imp = AssetImporter.GetAtPath(path) as TextureImporter;
                if (imp == null) continue;
                string lower = path.ToLowerInvariant();
                if (lower.Contains("_nor") || lower.Contains("_normal"))
                {
                    imp.textureType = TextureImporterType.NormalMap;
                    imp.sRGBTexture = false;
                }
                else if (lower.Contains("_rough") || lower.Contains("_arm") || lower.Contains("_metal") || lower.Contains("_alpha"))
                {
                    imp.sRGBTexture = false;
                }
                else if (lower.Contains("leaf_spray") || lower.Contains("_rgba_"))
                {
                    imp.sRGBTexture = true;
                    imp.alphaIsTransparency = true;
                    imp.wrapMode = TextureWrapMode.Clamp;
                }
                else
                {
                    imp.sRGBTexture = true;
                    imp.wrapMode = TextureWrapMode.Repeat;
                }
                imp.anisoLevel = 8;
                imp.SaveAndReimport();
            }

            // Enable tangents on custom OBJ trees & FBX props
            foreach (var guid in AssetDatabase.FindAssets("t:Model", new[] { $"{ART}/Models" }))
            {
                string path = AssetDatabase.GUIDToAssetPath(guid);
                var mi = AssetImporter.GetAtPath(path) as ModelImporter;
                if (mi == null) continue;
                mi.importNormals = ModelImporterNormals.Import;
                mi.importTangents = ModelImporterTangents.CalculateMikk;
                mi.SaveAndReimport();
            }
        }

        private static UniversalRenderPipelineAsset CreateURPAssets()
        {
            string renPath = $"{SET_DIR}/OMF_URPRenderer.asset";
            string pipePath = $"{SET_DIR}/OMF_URPAsset.asset";

            var rendererData = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(renPath);
            if (rendererData == null)
            {
                rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(rendererData, renPath);
            }
            EnsureSSAOFeature(rendererData);

            var urpAsset = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(pipePath);
            if (urpAsset == null)
            {
                urpAsset = UniversalRenderPipelineAsset.Create(rendererData);
                AssetDatabase.CreateAsset(urpAsset, pipePath);
            }
            urpAsset.supportsHDR = true;
            urpAsset.msaaSampleCount = 4;
            urpAsset.shadowDistance = 110f;
            urpAsset.shadowCascadeCount = 4;
            EditorUtility.SetDirty(urpAsset);
            GraphicsSettings.defaultRenderPipeline = urpAsset;
            QualitySettings.renderPipeline = urpAsset;
            return urpAsset;
        }

        private static void EnsureSSAOFeature(UniversalRendererData rendererData)
        {
            try
            {
                var ssaoType = Type.GetType("UnityEngine.Rendering.Universal.ScreenSpaceAmbientOcclusion, Unity.RenderPipelines.Universal.Runtime");
                if (ssaoType == null) return;

                var so = new SerializedObject(rendererData);
                var featProp = so.FindProperty("m_RendererFeatures");
                var mapProp = so.FindProperty("m_RendererFeatureMap");
                if (featProp == null || mapProp == null) return;

                for (int i = 0; i < featProp.arraySize; i++)
                {
                    var el = featProp.GetArrayElementAtIndex(i).objectReferenceValue;
                    if (el != null && el.GetType() == ssaoType) return;
                }

                var ssao = ScriptableObject.CreateInstance(ssaoType);
                ssao.name = "OMF_SSAO";
                AssetDatabase.AddObjectToAsset(ssao, rendererData);
                AssetDatabase.TryGetGUIDAndLocalFileIdentifier(ssao, out _, out long localId);

                // Tune SHRED A BILLION / Potato Please-style grounded contact shadows
                var sso = new SerializedObject(ssao);
                var settings = sso.FindProperty("m_Settings");
                if (settings != null)
                {
                    var intensity = settings.FindPropertyRelative("Intensity");
                    var radius = settings.FindPropertyRelative("Radius");
                    if (intensity != null) intensity.floatValue = 0.45f;
                    if (radius != null) radius.floatValue = 0.35f;
                    sso.ApplyModifiedPropertiesWithoutUndo();
                }

                featProp.InsertArrayElementAtIndex(featProp.arraySize);
                featProp.GetArrayElementAtIndex(featProp.arraySize - 1).objectReferenceValue = ssao;
                mapProp.InsertArrayElementAtIndex(mapProp.arraySize);
                mapProp.GetArrayElementAtIndex(mapProp.arraySize - 1).longValue = localId;
                so.ApplyModifiedPropertiesWithoutUndo();
                EditorUtility.SetDirty(rendererData);
                rendererData.SetDirty();
            }
            catch (Exception e) { Debug.LogWarning("[One Million Fruit] SSAO otomatik eklenemedi: " + e.Message); }
        }

        private static VolumeProfile CreateVolumeProfile()
        {
            string path = $"{SET_DIR}/OMF_SunsetVolume.asset";
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            AssetDatabase.CreateAsset(profile, path);

            var tm = profile.Add<Tonemapping>(true);
            tm.mode.Override(TonemappingMode.ACES);

            var bl = profile.Add<Bloom>(true);
            bl.threshold.Override(0.95f);
            bl.intensity.Override(0.38f);
            bl.scatter.Override(0.72f);

            var ca = profile.Add<ColorAdjustments>(true);
            ca.postExposure.Override(0.22f);
            ca.contrast.Override(14f);
            ca.saturation.Override(14f);

            var st = profile.Add<SplitToning>(true);
            st.shadows.Override(new Color(0.45f, 0.49f, 0.58f));
            st.highlights.Override(new Color(0.62f, 0.52f, 0.39f));
            st.balance.Override(18f);

            var vig = profile.Add<Vignette>(true);
            vig.intensity.Override(0.22f);
            vig.smoothness.Override(0.42f);

            var fg = profile.Add<FilmGrain>(true);
            fg.intensity.Override(0.08f);

            EditorUtility.SetDirty(profile);
            return profile;
        }

        private struct MaterialSet
        {
            public Material skybox, terrain, cobble, stone, bark, wood, darkWood, plaster, roof, slate, iron, water;
            public Material folApple, folPear, folOrange;
            public Material lodApple, lodPear, lodOrange;
            public Material fruitApple, fruitPear, fruitOrange;
            public Material warmBulb, glass;
        }

        private static Texture2D LoadTex(string rel) => AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/Textures/{rel}");

        private static Material MakeURPLit(string name, string prefix, Color tint, Vector2 tile, float smooth = 0.22f, float metal = 0f)
        {
            string p = $"{MAT_DIR}/{name}.mat";
            var m = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            m.SetColor("_BaseColor", tint);
            m.SetFloat("_Smoothness", smooth);
            m.SetFloat("_Metallic", metal);
            if (!string.IsNullOrEmpty(prefix))
            {
                var d = LoadTex($"{prefix}_diff.jpg");
                var n = LoadTex($"{prefix}_nor.jpg");
                if (d != null) { m.SetTexture("_BaseMap", d); m.SetTextureScale("_BaseMap", tile); }
                if (n != null) { m.SetTexture("_BumpMap", n); m.SetFloat("_BumpScale", 1.0f); m.EnableKeyword("_NORMALMAP"); m.SetTextureScale("_BumpMap", tile); }
            }
            m.enableInstancing = true;
            AssetDatabase.CreateAsset(m, p);
            return m;
        }

        private static Material GetOrCreateFBXMaterial(string modelName)
        {
            string matPath = $"{MAT_DIR}/FBX_{modelName}.mat";
            var existing = AssetDatabase.LoadAssetAtPath<Material>(matPath);
            if (existing != null) return existing;

            bool isFoliage = modelName == "fern_02" || modelName == "shrub_03" || modelName == "shrub_sorrel_01";
            bool isMetal = modelName == "hand_truck" || modelName == "cross_pein_hammer" || modelName == "vintage_oil_lamp";
            string texDir = $"{ART}/Models/{modelName}/textures";

            var m = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            m.SetColor("_BaseColor", Color.white);
            m.SetFloat("_Smoothness", isFoliage ? 0.18f : isMetal ? 0.56f : modelName.StartsWith("food_") ? 0.55f : 0.26f);
            m.SetFloat("_Metallic", isMetal ? 0.65f : 0f);

            Texture2D diff = isFoliage
                ? AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{modelName}_rgba_1k.png")
                : AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{modelName}_diff_1k.jpg");
            if (diff == null) diff = AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{modelName}_diff_1k.png");
            if (diff != null) m.SetTexture("_BaseMap", diff);

            Texture2D nor = AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{modelName}_nor_gl_1k.exr");
            if (nor == null) nor = AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{modelName}_nor_gl_1k.png");
            if (nor != null) { m.SetTexture("_BumpMap", nor); m.SetFloat("_BumpScale", 1.0f); m.EnableKeyword("_NORMALMAP"); }

            if (isFoliage)
            {
                m.SetFloat("_AlphaClip", 1f);
                m.SetFloat("_Cutoff", 0.42f);
                m.SetFloat("_Cull", 0f);
                m.EnableKeyword("_ALPHATEST_ON");
                m.renderQueue = (int)RenderQueue.AlphaTest;
                m.SetOverrideTag("RenderType", "TransparentCutout");
            }
            m.enableInstancing = true;
            AssetDatabase.CreateAsset(m, matPath);
            return m;
        }

        private static MaterialSet CreateAllMaterials()
        {
            var s = new MaterialSet();

            // 2K Sunset HDRI Skybox (Latitude Longitude 360 equirectangular)
            s.skybox = new Material(Shader.Find("Skybox/Panoramic"));
            var hdr = AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/HDR/rosendal_park_sunset_2k.hdr");
            if (hdr != null) s.skybox.SetTexture("_MainTex", hdr);
            s.skybox.SetFloat("_Exposure", 1.05f);
            s.skybox.SetFloat("_Mapping", 1f);
            s.skybox.SetFloat("_ImageType", 0f);
            AssetDatabase.CreateAsset(s.skybox, $"{MAT_DIR}/OMF_SunsetSky.mat");

            // Terrain blend shader
            s.terrain = new Material(Shader.Find("OneMillionFruit/TerrainBlend") ?? Shader.Find("Universal Render Pipeline/Lit"));
            s.terrain.SetTexture("_MainTex", LoadTex("grass_diff.jpg"));
            s.terrain.SetTexture("_NormalMap", LoadTex("grass_nor.jpg"));
            s.terrain.SetTexture("_DirtTex", LoadTex("dirt_diff.jpg"));
            s.terrain.SetFloat("_TileScale", 0.14f);
            AssetDatabase.CreateAsset(s.terrain, $"{MAT_DIR}/OMF_Terrain.mat");

            s.cobble = MakeURPLit("OMF_Cobble", "cobble", new Color(0.95f, 0.92f, 0.88f), new Vector2(8, 8), 0.25f);
            s.stone = MakeURPLit("OMF_Stone", "stone", new Color(0.92f, 0.90f, 0.86f), new Vector2(2, 2), 0.16f);
            s.bark = MakeURPLit("OMF_Bark", "bark", new Color(0.90f, 0.84f, 0.78f), new Vector2(1, 1), 0.08f);
            s.wood = MakeURPLit("OMF_Wood", "wood", new Color(0.90f, 0.82f, 0.72f), new Vector2(1, 1), 0.22f);
            s.darkWood = MakeURPLit("OMF_DarkWood", "wood", new Color(0.54f, 0.42f, 0.32f), new Vector2(1, 1), 0.20f);
            s.plaster = MakeURPLit("OMF_Plaster", "plaster", new Color(0.94f, 0.90f, 0.82f), new Vector2(2, 2), 0.12f);
            s.roof = MakeURPLit("OMF_Roof", "roof", new Color(0.95f, 0.86f, 0.78f), new Vector2(3, 3), 0.28f);
            s.slate = MakeURPLit("OMF_Slate", "slate", new Color(0.86f, 0.90f, 0.94f), new Vector2(3, 3), 0.36f);
            s.iron = MakeURPLit("OMF_Iron", null, new Color(0.16f, 0.18f, 0.20f), Vector2.one, 0.62f, 0.86f);
            s.glass = MakeURPLit("OMF_Glass", null, new Color(0.98f, 0.76f, 0.44f), Vector2.one, 0.88f, 0.25f);
            s.glass.SetColor("_EmissionColor", new Color(1.6f, 0.95f, 0.38f));
            s.glass.EnableKeyword("_EMISSION");

            s.warmBulb = MakeURPLit("OMF_WarmBulb", null, new Color(1f, 0.86f, 0.56f), Vector2.one, 0.5f);
            s.warmBulb.SetColor("_EmissionColor", new Color(3.2f, 2.0f, 0.85f));
            s.warmBulb.EnableKeyword("_EMISSION");

            // Water shader
            s.water = new Material(Shader.Find("OneMillionFruit/Water") ?? Shader.Find("Universal Render Pipeline/Lit"));
            s.water.SetTexture("_NormalMap", LoadTex("water_normal.png"));
            AssetDatabase.CreateAsset(s.water, $"{MAT_DIR}/OMF_Water.mat");

            // Wind-swaying botanical foliage shaders
            s.folApple = MakeFoliageMat("OMF_FolApple", "leaf_spray_apple.png", new Color(1f, 1f, 1f));
            s.folPear = MakeFoliageMat("OMF_FolPear", "leaf_spray_pear.png", new Color(1f, 1f, 1f));
            s.folOrange = MakeFoliageMat("OMF_FolOrange", "leaf_spray_orange.png", new Color(1f, 1f, 1f));

            s.lodApple = MakeURPLit("OMF_LODApple", null, new Color(0.30f, 0.44f, 0.20f), Vector2.one, 0.08f);
            s.lodPear = MakeURPLit("OMF_LODPear", null, new Color(0.37f, 0.48f, 0.22f), Vector2.one, 0.08f);
            s.lodOrange = MakeURPLit("OMF_LODOrange", null, new Color(0.22f, 0.41f, 0.20f), Vector2.one, 0.08f);

            // Real photogrammetry fruits
            s.fruitApple = MakeURPLit("OMF_FruitApple", null, new Color(0.86f, 0.16f, 0.14f), Vector2.one, 0.62f);
            var ad = AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/Models/food_apple_01/textures/food_apple_01_diff_1k.jpg");
            if (ad != null) { s.fruitApple.SetTexture("_BaseMap", ad); s.fruitApple.SetColor("_BaseColor", Color.white); }
            var an = AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/Models/food_apple_01/textures/food_apple_01_nor_gl_1k.exr");
            if (an != null) { s.fruitApple.SetTexture("_BumpMap", an); s.fruitApple.EnableKeyword("_NORMALMAP"); }

            s.fruitPear = MakeURPLit("OMF_FruitPear", null, new Color(0.72f, 0.78f, 0.32f), Vector2.one, 0.50f);
            var pd = AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/Models/food_pears_asian_01/textures/food_pears_asian_01_diff_1k.jpg");
            if (pd != null) { s.fruitPear.SetTexture("_BaseMap", pd); s.fruitPear.SetColor("_BaseColor", Color.white); }
            var pn = AssetDatabase.LoadAssetAtPath<Texture2D>($"{ART}/Models/food_pears_asian_01/textures/food_pears_asian_01_nor_gl_1k.exr");
            if (pn != null) { s.fruitPear.SetTexture("_BumpMap", pn); s.fruitPear.EnableKeyword("_NORMALMAP"); }

            s.fruitOrange = MakeURPLit("OMF_FruitOrange", null, Color.white, Vector2.one, 0.48f);
            s.fruitOrange.SetTexture("_BaseMap", LoadTex("orange_peel_diff.png"));
            var on = LoadTex("orange_peel_nor.png");
            if (on != null) { s.fruitOrange.SetTexture("_BumpMap", on); s.fruitOrange.EnableKeyword("_NORMALMAP"); }

            return s;
        }

        private static Material MakeFoliageMat(string name, string texFile, Color tint)
        {
            var sh = Shader.Find("OneMillionFruit/FoliageWind") ?? Shader.Find("Universal Render Pipeline/Lit");
            var m = new Material(sh);
            m.SetTexture("_BaseMap", LoadTex(texFile));
            m.SetColor("_BaseColor", tint);
            m.enableInstancing = true;
            AssetDatabase.CreateAsset(m, $"{MAT_DIR}/{name}.mat");
            return m;
        }

        private static Mesh LoadMesh(string path)
        {
            var obj = AssetDatabase.LoadAssetAtPath<GameObject>(path);
            if (obj == null) return null;
            var mf = obj.GetComponentInChildren<MeshFilter>();
            return mf != null ? mf.sharedMesh : null;
        }

        private static float ComputeNormalizedFruitScale(Mesh mesh, float targetHeight)
        {
            if (mesh == null) return 1f;
            float h = Mathf.Max(0.01f, mesh.bounds.size.y);
            return Mathf.Clamp(targetHeight / h, 0.2f, 18f);
        }

        private static void ApplyURPMatToHierarchy(GameObject go, Material urpMat)
        {
            if (go == null || urpMat == null) return;
            foreach (var r in go.GetComponentsInChildren<Renderer>(true))
                r.sharedMaterial = urpMat;
        }

        private static void NormalizeAndGround(GameObject go, float targetHeight, Vector3 targetPos, bool ground)
        {
            if (go == null) return;
            var renderers = go.GetComponentsInChildren<Renderer>(true);
            if (renderers.Length == 0) return;
            Bounds b = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++) b.Encapsulate(renderers[i].bounds);
            float h = Mathf.Max(0.01f, b.size.y);
            float factor = Mathf.Clamp(targetHeight / h, 0.05f, 30f);
            go.transform.localScale *= factor;

            if (ground)
            {
                b = renderers[0].bounds;
                for (int i = 1; i < renderers.Length; i++) b.Encapsulate(renderers[i].bounds);
                float dy = targetPos.y - b.min.y;
                go.transform.position += new Vector3(0f, dy, 0f);
            }
        }

        private static GameObject PlaceFBX(string modelName, Vector3 pos, float yaw, float targetHeight, Transform parent = null, bool ground = true)
        {
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>($"{ART}/Models/{modelName}/{modelName}.fbx");
            if (prefab == null) return null;
            var go = (GameObject)PrefabUtility.InstantiatePrefab(prefab, parent);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            go.transform.localScale = Vector3.one;
            ApplyURPMatToHierarchy(go, GetOrCreateFBXMaterial(modelName));
            if (targetHeight > 0f) NormalizeAndGround(go, targetHeight, pos, ground);
            return go;
        }

        private static void BuildSceneContents(UniversalRenderPipelineAsset urp, VolumeProfile volProf, MaterialSet m)
        {
            RenderSettings.skybox = m.skybox;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.85f, 0.60f, 0.44f);
            RenderSettings.fogDensity = 0.00085f;
            RenderSettings.ambientMode = AmbientMode.Skybox;

            // Sun Directional Light
            var sunGO = new GameObject("SunLight");
            var sun = sunGO.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1f, 0.78f, 0.49f);
            sun.intensity = 2.85f;
            sun.shadows = LightShadows.Soft;
            sunGO.transform.rotation = Quaternion.Euler(17f, -128f, 0f);

            // Global URP Post-Processing Volume (ACES + Bloom + Split Toning + Vignette + Film Grain)
            var volGO = new GameObject("GlobalVolume");
            var vol = volGO.AddComponent<Volume>();
            vol.isGlobal = true;
            vol.profile = volProf;

            // Realtime ReflectionProbe for metallic buckets, car paint, glass & water
            var probeGO = new GameObject("CourtyardReflectionProbe");
            probeGO.transform.position = new Vector3(0f, 4f, 0f);
            var probe = probeGO.AddComponent<ReflectionProbe>();
            probe.mode = ReflectionProbeMode.Realtime;
            probe.refreshMode = ReflectionProbeRefreshMode.ViaScripting;
            probe.size = new Vector3(120, 40, 120);

            // EventSystem for UGUI buttons & mobile virtual joystick
            new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));

            // Core managers root
            var root = new GameObject("OMF_Systems");
            var gm = root.AddComponent<GameManager>();
            var audio = root.AddComponent<ProceduralAudio>();
            var streamer = root.AddComponent<OrchardStreamer>();
            var physPool = root.AddComponent<FruitPhysicsPool>();
            var ui = root.AddComponent<GameUI>();

            gm.audioSys = audio; gm.streamer = streamer; gm.physicsPool = physPool; gm.ui = ui;
            gm.sunLight = sun; gm.globalVolume = vol; gm.envProbe = probe;
            ui.gm = gm;
            physPool.audioSystem = audio;

            // Load organic tree meshes + real photogrammetry fruit meshes
            var appleMesh = LoadMesh($"{ART}/Models/food_apple_01/food_apple_01.fbx");
            var pearMesh = LoadMesh($"{ART}/Models/food_pears_asian_01/food_pears_asian_01.fbx");
            var orangeMesh = LoadMesh($"{ART}/Models/food_lime_01/food_lime_01.fbx");
            var unitCube = Resources.GetBuiltinResource<Mesh>("Cube.fbx");

            streamer.terrainMat = m.terrain;
            streamer.wallMat = m.stone;
            streamer.wallCubeMesh = unitCube;
            streamer.normalTrunkMesh = LoadMesh($"{ART}/Models/Trees/OrchardTree_Normal_Trunk.obj");
            streamer.normalCanopyMesh = LoadMesh($"{ART}/Models/Trees/OrchardTree_Normal_Canopy.obj");
            streamer.giantTrunkMesh = LoadMesh($"{ART}/Models/Trees/OrchardTree_Giant_Trunk.obj");
            streamer.giantCanopyMesh = LoadMesh($"{ART}/Models/Trees/OrchardTree_Giant_Canopy.obj");
            streamer.lodCanopyMesh = LoadMesh($"{ART}/Models/Trees/OrchardTree_LOD.obj");
            streamer.barkMat = m.bark;
            streamer.appleCanopyMat = m.folApple;
            streamer.pearCanopyMat = m.folPear;
            streamer.orangeCanopyMat = m.folOrange;
            streamer.lodAppleMat = m.lodApple;
            streamer.lodPearMat = m.lodPear;
            streamer.lodOrangeMat = m.lodOrange;
            float appleScale = ComputeNormalizedFruitScale(appleMesh, 0.34f);
            float pearScale = ComputeNormalizedFruitScale(pearMesh, 0.35f);
            float orangeScale = ComputeNormalizedFruitScale(orangeMesh, 0.33f);

            streamer.appleFruitMesh = appleMesh; streamer.appleFruitMat = m.fruitApple; streamer.appleFruitScale = appleScale;
            streamer.pearFruitMesh = pearMesh; streamer.pearFruitMat = m.fruitPear; streamer.pearFruitScale = pearScale;
            streamer.orangeFruitMesh = orangeMesh; streamer.orangeFruitMat = m.fruitOrange; streamer.orangeFruitScale = orangeScale;

            physPool.appleMesh = appleMesh; physPool.appleMat = m.fruitApple; physPool.appleScale = appleScale;
            physPool.pearMesh = pearMesh; physPool.pearMat = m.fruitPear; physPool.pearScale = pearScale;
            physPool.orangeMesh = orangeMesh; physPool.orangeMat = m.fruitOrange; physPool.orangeScale = orangeScale;

            // Player First-Person Controller + Camera + Real Scanned Basket/Bucket Rig!
            var pGO = new GameObject("Player");
            pGO.transform.position = WorldConfig.PLAYER_SPAWN;
            var pc = pGO.AddComponent<PlayerController>();
            var camGO = new GameObject("MainCamera");
            camGO.tag = "MainCamera";
            var cam = camGO.AddComponent<Camera>();
            cam.nearClipPlane = 0.15f;
            cam.farClipPlane = 3200f;
            cam.fieldOfView = 59f;
            camGO.AddComponent<AudioListener>();
            pc.playerCamera = cam;

            var handRoot = new GameObject("FP_Hand").transform;
            handRoot.SetParent(camGO.transform, false);
            handRoot.localPosition = new Vector3(0.34f, -0.28f, 0.50f);
            var palm = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            palm.transform.SetParent(handRoot, false);
            palm.transform.localScale = new Vector3(0.11f, 0.08f, 0.14f);
            var skinMat = MakeURPLit("OMF_Skin", null, new Color(0.84f, 0.65f, 0.52f), Vector2.one, 0.35f);
            palm.GetComponent<Renderer>().sharedMaterial = skinMat;
            Object.DestroyImmediate(palm.GetComponent<Collider>());
            var glow = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            glow.transform.SetParent(handRoot, false);
            glow.transform.localPosition = new Vector3(0f, 0.05f, -0.08f);
            glow.transform.localScale = Vector3.one * 0.06f;
            glow.GetComponent<Renderer>().sharedMaterial = m.warmBulb;
            Object.DestroyImmediate(glow.GetComponent<Collider>());
            pc.fpHandRoot = handRoot;
            pc.readyWristGlow = glow;

            var gearRoot = new GameObject("FP_GearHolder").transform;
            gearRoot.SetParent(camGO.transform, false);
            gearRoot.localPosition = new Vector3(-0.26f, -0.36f, 0.62f);
            pc.fpGearHolder = gearRoot;
            pc.basketGearGO = PlaceFBX("wicker_basket_01", Vector3.zero, 0f, 0.28f, gearRoot, false);
            if (pc.basketGearGO != null) pc.basketGearGO.transform.localPosition = Vector3.zero;
            pc.bucketGearGO = PlaceFBX("wooden_bucket_01", Vector3.zero, 0f, 0.30f, gearRoot, false);
            if (pc.bucketGearGO != null) { pc.bucketGearGO.transform.localPosition = Vector3.zero; pc.bucketGearGO.SetActive(false); }
            var sack = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            sack.name = "BurlapSack"; sack.transform.SetParent(gearRoot, false); sack.transform.localScale = new Vector3(0.32f, 0.26f, 0.32f);
            sack.GetComponent<Renderer>().sharedMaterial = m.wood; Object.DestroyImmediate(sack.GetComponent<Collider>()); sack.SetActive(false);
            pc.sackGearGO = sack;
            var barrow = GameObject.CreatePrimitive(PrimitiveType.Cube);
            barrow.name = "Wheelbarrow"; barrow.transform.SetParent(gearRoot, false); barrow.transform.localScale = new Vector3(0.42f, 0.22f, 0.56f);
            barrow.GetComponent<Renderer>().sharedMaterial = m.darkWood; Object.DestroyImmediate(barrow.GetComponent<Collider>()); barrow.SetActive(false);
            pc.barrowGearGO = barrow;
            pc.fpShadeRenderers = new Renderer[] { palm.GetComponent<Renderer>() };
            gm.player = pc;

            // Drivable Harvest Vehicle (Toplama Arabası)
            var vGO = BuildVehicleObject(m, WorldConfig.VEHICLE_SPAWN);
            gm.vehicle = vGO.GetComponent<DrivableVehicle>();

            // Build Village Plaza + Market + Workshop + Fountain + Cottages + Windmill + Lake + Real CC0 Props!
            var env = new GameObject("Village_Environment").transform;
            BuildVillage(env, m, gm);
        }

        private static GameObject BuildVehicleObject(MaterialSet m, Vector3 pos)
        {
            var go = new GameObject("ToplamaArabasi");
            go.transform.position = pos;
            var dv = go.AddComponent<DrivableVehicle>();

            var paint = MakeURPLit("OMF_CarPaint", null, new Color(0.16f, 0.30f, 0.20f), Vector2.one, 0.78f, 0.55f);
            var chassis = GameObject.CreatePrimitive(PrimitiveType.Cube);
            chassis.transform.SetParent(go.transform, false);
            chassis.transform.localPosition = new Vector3(0f, 0.72f, 0f);
            chassis.transform.localScale = new Vector3(1.9f, 0.45f, 3.6f);
            chassis.GetComponent<Renderer>().sharedMaterial = paint;

            var bed = GameObject.CreatePrimitive(PrimitiveType.Cube);
            bed.transform.SetParent(go.transform, false);
            bed.transform.localPosition = new Vector3(0f, 1.05f, -0.75f);
            bed.transform.localScale = new Vector3(1.95f, 0.38f, 1.95f);
            bed.GetComponent<Renderer>().sharedMaterial = m.wood;

            var eye = new GameObject("CockpitEye").transform;
            eye.SetParent(go.transform, false);
            eye.localPosition = new Vector3(-0.36f, 1.58f, 0.1f);
            dv.cockpitEye = eye;

            var cargo = new GameObject("CargoMount").transform;
            cargo.SetParent(go.transform, false);
            cargo.localPosition = new Vector3(0f, 1.24f, -0.75f);
            dv.cargoMount = cargo;

            var sw = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            sw.transform.SetParent(go.transform, false);
            sw.transform.localPosition = new Vector3(-0.36f, 1.22f, 0.65f);
            sw.transform.localRotation = Quaternion.Euler(65f, 0f, 0f);
            sw.transform.localScale = new Vector3(0.36f, 0.03f, 0.36f);
            sw.GetComponent<Renderer>().sharedMaterial = m.iron;
            Object.DestroyImmediate(sw.GetComponent<Collider>());
            dv.steeringWheel = sw.transform;

            // 4 Wheels
            Vector3[] wPos = { new(-1.02f,0.42f,1.15f), new(1.02f,0.42f,1.15f), new(-1.02f,0.42f,-1.15f), new(1.02f,0.42f,-1.15f) };
            dv.wheelSpinMeshes = new Transform[4];
            dv.frontSteerPivots = new Transform[2];
            for (int i = 0; i < 4; i++)
            {
                var pivot = new GameObject("WheelPivot_" + i).transform;
                pivot.SetParent(go.transform, false);
                pivot.localPosition = wPos[i];
                var w = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                w.transform.SetParent(pivot, false);
                w.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
                w.transform.localScale = new Vector3(0.84f, 0.18f, 0.84f);
                w.GetComponent<Renderer>().sharedMaterial = m.iron;
                Object.DestroyImmediate(w.GetComponent<Collider>());
                dv.wheelSpinMeshes[i] = w.transform;
                if (i < 2) dv.frontSteerPivots[i] = pivot;
            }
            var dustGO = new GameObject("RearDust", typeof(ParticleSystem));
            dustGO.transform.SetParent(go.transform, false);
            dustGO.transform.localPosition = new Vector3(0f, 0.25f, -1.75f);
            dv.rearDust = dustGO.GetComponent<ParticleSystem>();
            go.SetActive(false);
            return go;
        }

        private static GameObject MakeBox(string name, Vector3 pos, Vector3 scale, Material mat, Transform parent, float yaw = 0f)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        private static void BuildVillage(Transform env, MaterialSet m, GameManager gm)
        {
            // Cobblestone Plaza
            var plaza = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            plaza.name = "Plaza";
            plaza.transform.SetParent(env, false);
            plaza.transform.position = new Vector3(0f, 0.02f, 0f);
            plaza.transform.localScale = new Vector3(48f, 0.04f, 48f);
            plaza.GetComponent<Renderer>().sharedMaterial = m.cobble;

            // Stone Fountain Well + Real Benches + Real Oak Buckets
            var fBasin = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            fBasin.name = "FountainBasin";
            fBasin.transform.SetParent(env, false);
            fBasin.transform.position = WorldConfig.FOUNTAIN_POS + Vector3.up * 0.42f;
            fBasin.transform.localScale = new Vector3(4.8f, 0.42f, 4.8f);
            fBasin.GetComponent<Renderer>().sharedMaterial = m.stone;
            var fCol = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            fCol.transform.SetParent(env, false);
            fCol.transform.position = WorldConfig.FOUNTAIN_POS + Vector3.up * 1.15f;
            fCol.transform.localScale = new Vector3(0.8f, 0.9f, 0.8f);
            fCol.GetComponent<Renderer>().sharedMaterial = m.stone;
            PlaceFBX("painted_wooden_bench", WorldConfig.FOUNTAIN_POS + new Vector3(-5.8f, 0f, 0f), 90f, 0.86f, env);
            PlaceFBX("painted_wooden_bench", WorldConfig.FOUNTAIN_POS + new Vector3(5.8f, 0f, 0f), -90f, 0.86f, env);
            PlaceFBX("wooden_bucket_01", WorldConfig.FOUNTAIN_POS + new Vector3(-2.9f, 0f, 1.1f), 25f, 0.46f, env);
            PlaceFBX("wooden_bucket_01", WorldConfig.FOUNTAIN_POS + new Vector3(2.8f, 0f, 1.6f), 110f, 0.46f, env);

            // Köy Pazarı + Real Crates + Barrels + Baskets + Scanned Fruits
            BuildPavilion("KoyPazari", WorldConfig.MARKET_POS, 26f, m.stone, m.wood, m.roof, m.warmBulb, env);
            PlaceFBX("wooden_crate_01", WorldConfig.MARKET_POS + new Vector3(3.1f, 0f, 2.8f), 20f, 0.62f, env);
            PlaceFBX("wooden_crate_02", WorldConfig.MARKET_POS + new Vector3(3.2f, 0.62f, 2.7f), 38f, 0.48f, env);
            PlaceFBX("wine_barrel_01", WorldConfig.MARKET_POS + new Vector3(-3.6f, 0f, 2.2f), 15f, 0.95f, env);
            PlaceFBX("wicker_basket_01", WorldConfig.MARKET_POS + new Vector3(1.9f, 0f, 3.4f), 12f, 0.46f, env);
            PlaceFBX("food_apple_01", WorldConfig.MARKET_POS + Quaternion.Euler(0f, 26f, 0f) * new Vector3(-1.1f, 1.38f, 1.15f), 0f, 0.24f, env);
            PlaceFBX("food_pears_asian_01", WorldConfig.MARKET_POS + Quaternion.Euler(0f, 26f, 0f) * new Vector3(1.1f, 1.38f, 1.15f), 40f, 0.25f, env);

            // Geliştirme Kulübesi + Hammer + Oil Lamp (grounded on rotated counter!) + Hand Truck + Barrels + Buckets
            BuildPavilion("GelistirmeKulubesi", WorldConfig.WORKSHOP_POS, -26f, m.stone, m.darkWood, m.slate, m.warmBulb, env);
            var wsRot = Quaternion.Euler(0f, -26f, 0f);
            PlaceFBX("cross_pein_hammer", WorldConfig.WORKSHOP_POS + wsRot * new Vector3(-1.2f, 1.38f, 1.12f), 45f, 0.22f, env);
            PlaceFBX("vintage_oil_lamp", WorldConfig.WORKSHOP_POS + wsRot * new Vector3(1.35f, 1.38f, 1.12f), 12f, 0.42f, env);
            PlaceFBX("hand_truck", WorldConfig.WORKSHOP_POS + new Vector3(-3.8f, 0f, 2.8f), 140f, 1.28f, env);
            PlaceFBX("wine_barrel_01", WorldConfig.WORKSHOP_POS + new Vector3(3.6f, 0f, 2.1f), 60f, 0.95f, env);
            PlaceFBX("wooden_bucket_01", WorldConfig.WORKSHOP_POS + new Vector3(1.9f, 0f, 3.1f), 90f, 0.48f, env);

            // 2 Timber-Framed Stone Cottages flanking South entrance (±11, 20.5)
            BuildCottage("Ev_Sol", new Vector3(-11f, 0f, 20.5f), 145f, m, env);
            BuildCottage("Ev_Sag", new Vector3(11f, 0f, 20.5f), -145f, m, env);
            PlaceFBX("wooden_axe_02", new Vector3(-15.2f, 0f, 18.8f), 30f, 0.85f, env);
            PlaceFBX("wicker_basket_01", new Vector3(14.8f, 0f, 18.5f), 65f, 0.46f, env);

            // 6 Courtyard Lamp Posts
            Vector2[] lamps = { new(-10, 12), new(10, 12), new(-18, -4), new(18, -4), new(-10, -20), new(10, -20) };
            foreach (var lp in lamps)
            {
                MakeBox("LampPole", new Vector3(lp.x, 2.1f, lp.y), new Vector3(0.22f, 4.2f, 0.22f), m.iron, env);
                var bulb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                bulb.transform.SetParent(env, false);
                bulb.transform.position = new Vector3(lp.x, 4.3f, lp.y);
                bulb.transform.localScale = Vector3.one * 0.36f;
                bulb.GetComponent<Renderer>().sharedMaterial = m.warmBulb;
                var pl = bulb.AddComponent<Light>();
                pl.type = LightType.Point;
                pl.color = new Color(1f, 0.72f, 0.38f);
                pl.intensity = 4.2f;
                pl.range = 16f;
            }

            // Stone Windmill overlooking north avenue
            float wy = WorldConfig.GetTerrainHeight(WorldConfig.WINDMILL_POS.x, WorldConfig.WINDMILL_POS.y);
            var wm = new GameObject("YelDegirmeni").transform;
            wm.SetParent(env, false);
            wm.position = new Vector3(WorldConfig.WINDMILL_POS.x, wy, WorldConfig.WINDMILL_POS.y);
            var wt = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            wt.transform.SetParent(wm, false);
            wt.transform.localPosition = new Vector3(0f, 6.2f, 0f);
            wt.transform.localScale = new Vector3(5.2f, 6.2f, 5.2f);
            wt.GetComponent<Renderer>().sharedMaterial = m.stone;
            var hub = new GameObject("BladesHub").transform;
            hub.SetParent(wm, false);
            hub.localPosition = new Vector3(0f, 11.4f, 2.8f);
            for (int i = 0; i < 4; i++)
            {
                var sail = GameObject.CreatePrimitive(PrimitiveType.Cube);
                sail.transform.SetParent(hub, false);
                float a = i * 90f;
                sail.transform.localRotation = Quaternion.Euler(0f, 0f, a);
                sail.transform.localPosition = Quaternion.Euler(0f, 0f, a) * new Vector3(0f, 3.2f, 0f);
                sail.transform.localScale = new Vector3(1.1f, 5.0f, 0.1f);
                sail.GetComponent<Renderer>().sharedMaterial = m.plaster;
            }
            gm.windmillHub = hub;

            // Southern Reflective Lake + Mossy Boulders + Woodland Ferns
            var lake = GameObject.CreatePrimitive(PrimitiveType.Plane);
            lake.name = "SouthernLake";
            lake.transform.SetParent(env, false);
            lake.transform.position = new Vector3(WorldConfig.POND_POS.x, WorldConfig.WATER_LEVEL, WorldConfig.POND_POS.y);
            lake.transform.localScale = new Vector3(WorldConfig.POND_RADIUS * 0.2f, 1f, WorldConfig.POND_RADIUS * 0.2f);
            lake.GetComponent<Renderer>().sharedMaterial = m.water;
            Object.DestroyImmediate(lake.GetComponent<Collider>());
            for (int i = 0; i < 10; i++)
            {
                float a = (i / 10f) * Mathf.PI * 2f;
                float rx = WorldConfig.POND_POS.x + Mathf.Cos(a) * (WorldConfig.POND_RADIUS + 2.5f);
                float rz = WorldConfig.POND_POS.y + Mathf.Sin(a) * (WorldConfig.POND_RADIUS + 2.5f);
                float ry = WorldConfig.GetTerrainHeight(rx, rz);
                PlaceFBX(i % 2 == 0 ? "rock_moss_set_01" : "fern_02", new Vector3(rx, ry, rz), a * Mathf.Rad2Deg, i % 2 == 0 ? 1.55f : 0.95f, env);
            }

            // 3 Grand Stone Archway Gates hugging the 29m base plaza + Shrub landscaping!
            foreach (var o in WorldConfig.ORCHARDS)
            {
                float gx = Mathf.Cos(o.centerAng) * o.innerR;
                float gz = Mathf.Sin(o.centerAng) * o.innerR;
                float yaw = Mathf.Atan2(Mathf.Cos(o.centerAng), Mathf.Sin(o.centerAng)) * Mathf.Rad2Deg;
                var gate = BuildArchGate(new Vector3(gx, 0f, gz), yaw, o.id == "apple" ? null : (o.id == "pear" ? FruitKind.Pear : FruitKind.Orange), m, env);
                if (gate.HasValue) gm.stageGates.Add(gate.Value);

                Vector3 side = new Vector3(-Mathf.Sin(o.centerAng), 0f, Mathf.Cos(o.centerAng));
                PlaceFBX("shrub_sorrel_01", new Vector3(gx, 0f, gz) + side * 6.2f, yaw, 0.85f, env);
                PlaceFBX("shrub_03", new Vector3(gx, 0f, gz) - side * 6.2f, yaw + 90f, 1.05f, env);
            }
            foreach (float rayAng in WorldConfig.DIVIDER_ANGLES)
            {
                float rx = Mathf.Cos(rayAng), rz = Mathf.Sin(rayAng);
                float nx = -rz, nz = rx;
                foreach (int sideSign in new[] { -1, 1 })
                {
                    float gx = rx * WorldConfig.RING_R + nx * sideSign * WorldConfig.ORCHARD_GAP_HALF;
                    float gz = rz * WorldConfig.RING_R + nz * sideSign * WorldConfig.ORCHARD_GAP_HALF;
                    int oi = WorldConfig.OrchardIndexAt(gx + nx * sideSign * 8f, gz + nz * sideSign * 8f, 0f);
                    FruitKind? lk = oi == 1 ? FruitKind.Pear : oi == 2 ? FruitKind.Orange : (FruitKind?)null;
                    var rg = BuildArchGate(new Vector3(gx, WorldConfig.GetTerrainHeight(gx, gz), gz), Mathf.Atan2(nx, nz) * Mathf.Rad2Deg, lk, m, env);
                    if (rg.HasValue) gm.stageGates.Add(rg.Value);
                }
            }

            // Fluttering butterflies & soaring birds
            gm.butterflies = new Transform[18];
            for (int i = 0; i < 18; i++)
            {
                var bf = GameObject.CreatePrimitive(PrimitiveType.Quad);
                bf.transform.SetParent(env, false);
                bf.transform.localScale = new Vector3(0.24f, 0.16f, 1f);
                bf.transform.position = new Vector3(Random.Range(-45f, 45f), Random.Range(2f, 4.5f), Random.Range(-45f, 45f));
                bf.GetComponent<Renderer>().sharedMaterial = m.warmBulb;
                Object.DestroyImmediate(bf.GetComponent<Collider>());
                gm.butterflies[i] = bf.transform;
            }
            gm.birds = new Transform[16];
            for (int i = 0; i < 16; i++)
            {
                var bd = GameObject.CreatePrimitive(PrimitiveType.Cube);
                bd.transform.SetParent(env, false);
                bd.transform.localScale = new Vector3(1.1f, 0.08f, 0.35f);
                bd.transform.position = new Vector3(Random.Range(-80f, 80f), Random.Range(24f, 44f), Random.Range(-80f, 80f));
                bd.GetComponent<Renderer>().sharedMaterial = m.iron;
                Object.DestroyImmediate(bd.GetComponent<Collider>());
                gm.birds[i] = bd.transform;
            }
        }

        private static void BuildPavilion(string name, Vector3 pos, float yaw, Material baseMat, Material woodMat, Material roofMat, Material bulbMat, Transform parent)
        {
            var g = new GameObject(name).transform;
            g.SetParent(parent, false);
            g.position = pos;
            g.rotation = Quaternion.Euler(0f, yaw, 0f);
            var rot = Quaternion.Euler(0f, yaw, 0f);
            MakeBox("Deck", pos + Vector3.up * 0.16f, new Vector3(7.4f, 0.32f, 5.2f), baseMat, g, yaw);
            MakeBox("Counter", pos + rot * new Vector3(0f, 0.85f, 1.15f), new Vector3(5.6f, 1.05f, 1.25f), woodMat, g, yaw);
            // 4 solid corner timber posts grounding the roof
            Vector3[] posts = { new(-3.2f, 2.2f, -2.1f), new(3.2f, 2.2f, -2.1f), new(-3.2f, 2.2f, 2.1f), new(3.2f, 2.2f, 2.1f) };
            for (int i = 0; i < posts.Length; i++)
                MakeBox("Post_" + i, pos + rot * posts[i], new Vector3(0.32f, 3.85f, 0.32f), woodMat, g, yaw);
            MakeBox("BackWall", pos + rot * new Vector3(0f, 2.15f, -2.15f), new Vector3(6.4f, 3.65f, 0.28f), baseMat, g, yaw);
            MakeBox("Roof", pos + Vector3.up * 4.2f, new Vector3(8.2f, 0.55f, 6.2f), roofMat, g, yaw);
            var bulb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            bulb.transform.SetParent(g, false);
            bulb.transform.localPosition = new Vector3(0f, 3.45f, 1.2f);
            bulb.transform.localScale = Vector3.one * 0.26f;
            bulb.GetComponent<Renderer>().sharedMaterial = bulbMat;
            Object.DestroyImmediate(bulb.GetComponent<Collider>());
            var plGO = new GameObject("LanternLight", typeof(Light));
            plGO.transform.SetParent(g, false);
            plGO.transform.localPosition = new Vector3(0f, 3.3f, 1.2f);
            var pl = plGO.GetComponent<Light>();
            pl.type = LightType.Point; pl.color = new Color(1f, 0.72f, 0.36f); pl.intensity = 6f; pl.range = 18f;
        }

        private static void BuildCottage(string name, Vector3 pos, float yaw, MaterialSet m, Transform parent)
        {
            var g = new GameObject(name).transform;
            g.SetParent(parent, false);
            g.position = pos;
            g.rotation = Quaternion.Euler(0f, yaw, 0f);
            var rot = Quaternion.Euler(0f, yaw, 0f);
            MakeBox("Base", pos + Vector3.up * 0.6f, new Vector3(8.2f, 1.2f, 6.4f), m.stone, g, yaw);
            MakeBox("Walls", pos + Vector3.up * 2.8f, new Vector3(7.8f, 3.2f, 6.0f), m.plaster, g, yaw);
            // Pitched gable roof slopes + stone chimney + timber door
            var rL = MakeBox("Roof_L", pos + rot * new Vector3(0f, 5.15f, 1.72f), new Vector3(8.8f, 0.38f, 4.15f), m.roof, g, yaw);
            rL.transform.localRotation = Quaternion.Euler(30f, 0f, 0f);
            var rR = MakeBox("Roof_R", pos + rot * new Vector3(0f, 5.15f, -1.72f), new Vector3(8.8f, 0.38f, 4.15f), m.roof, g, yaw);
            rR.transform.localRotation = Quaternion.Euler(-30f, 0f, 0f);
            MakeBox("Chimney", pos + rot * new Vector3(2.4f, 6.1f, -0.9f), new Vector3(0.95f, 2.2f, 0.95f), m.stone, g, yaw);
            var door = MakeBox("Door", pos + rot * new Vector3(0f, 1.65f, 3.04f), new Vector3(1.25f, 2.25f, 0.14f), m.darkWood, g, yaw);
            Object.DestroyImmediate(door.GetComponent<Collider>());
            var win = MakeBox("Win", pos + new Vector3(0f, 2.8f, 0f), new Vector3(1.2f, 1.1f, 6.18f), m.glass, g, yaw);
            Object.DestroyImmediate(win.GetComponent<Collider>());
        }

        private static GateVisualRef? BuildArchGate(Vector3 pos, float yaw, FruitKind? lockedKind, MaterialSet m, Transform parent)
        {
            var g = new GameObject("Gate_" + (lockedKind?.ToString() ?? "Apple")).transform;
            g.SetParent(parent, false);
            g.position = pos;
            g.rotation = Quaternion.Euler(0f, yaw, 0f);
            var pL = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pL.transform.SetParent(g, false); pL.transform.localPosition = new Vector3(-4.6f, 2.5f, 0f); pL.transform.localScale = new Vector3(1.5f, 2.5f, 1.5f); pL.GetComponent<Renderer>().sharedMaterial = m.stone;
            var pR = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pR.transform.SetParent(g, false); pR.transform.localPosition = new Vector3(4.6f, 2.5f, 0f); pR.transform.localScale = new Vector3(1.5f, 2.5f, 1.5f); pR.GetComponent<Renderer>().sharedMaterial = m.stone;
            var beam = GameObject.CreatePrimitive(PrimitiveType.Cube);
            beam.transform.SetParent(g, false); beam.transform.localPosition = new Vector3(0f, 5.05f, 0f); beam.transform.localScale = new Vector3(10.6f, 0.42f, 0.45f); beam.GetComponent<Renderer>().sharedMaterial = m.darkWood;

            if (!lockedKind.HasValue) return null;
            var ll = new GameObject("LeftLeaf").transform; ll.SetParent(g, false); ll.localPosition = new Vector3(-4f, 0f, 0f);
            var lb = GameObject.CreatePrimitive(PrimitiveType.Cube); lb.transform.SetParent(ll, false); lb.transform.localPosition = new Vector3(2f, 1.5f, 0f); lb.transform.localScale = new Vector3(3.9f, 2.6f, 0.14f); lb.GetComponent<Renderer>().sharedMaterial = m.iron;
            var rl = new GameObject("RightLeaf").transform; rl.SetParent(g, false); rl.localPosition = new Vector3(4f, 0f, 0f);
            var rb = GameObject.CreatePrimitive(PrimitiveType.Cube); rb.transform.SetParent(rl, false); rb.transform.localPosition = new Vector3(-2f, 1.5f, 0f); rb.transform.localScale = new Vector3(3.9f, 2.6f, 0.14f); rb.GetComponent<Renderer>().sharedMaterial = m.iron;
            return new GateVisualRef { lockedKind = lockedKind.Value, leftLeaf = ll, rightLeaf = rl, worldPos = pos, openProgress = 0f };
        }
    }
}
#endif
