using System.Collections.Generic;
using UnityEngine;

namespace OneMillionFruit
{
    public class PhysicsFruitItem : MonoBehaviour
    {
        public FruitKind kind;
        public Rigidbody rb;
        public float age;
        public float scoopAt;
        public bool scooping;
        public float scoopAge;
        public Vector3 scoopStart;
        public Transform target;
        public Vector3 baseScale;
        public ProceduralAudio audioRef;

        private void OnCollisionEnter(Collision col)
        {
            if (scooping || audioRef == null) return;
            float spd = col.relativeVelocity.magnitude;
            if (spd > 1.4f) audioRef.PlayBounce(spd);
        }
    }

    /// <summary>
    /// Tactile SHRED A BILLION / Potato Please-style rigid-body fruit pool:
    /// Real Unity Rigidbody + SphereCollider + bouncy PhysicsMaterial fruits rain off shaken
    /// branches, bounce/roll down sloped hills with velocity-scaled foley, then magnetically
    /// swoop straight into your basket or harvest vehicle!
    /// </summary>
    public class FruitPhysicsPool : MonoBehaviour
    {
        public Mesh appleMesh;
        public Material appleMat;
        public float appleScale = 1f;
        public Mesh pearMesh;
        public Material pearMat;
        public float pearScale = 1f;
        public Mesh orangeMesh;
        public Material orangeMat;
        public float orangeScale = 1f;
        public ProceduralAudio audioSystem;

        public float GetMeshScale(FruitKind kind) =>
            kind == FruitKind.Apple ? appleScale : kind == FruitKind.Pear ? pearScale : orangeScale;

        private const int MAX_LIVE = 72;
        private readonly List<PhysicsFruitItem> live = new List<PhysicsFruitItem>(MAX_LIVE);
        private PhysicsMaterial bouncyMat;

        private void Awake()
        {
            bouncyMat = new PhysicsMaterial("OMF_FruitBounce")
            {
                bounciness = 0.52f,
                dynamicFriction = 0.36f,
                staticFriction = 0.42f,
                bounceCombine = PhysicsMaterialCombine.Maximum
            };
        }

        public void SpawnHarvestAvalanche(Vector3 treeTop, Transform collector, FruitKind kind, int count, bool isOneHit)
        {
            int spawnN = Mathf.Clamp(isOneHit ? 48 : count, 3, isOneHit ? 48 : 14);
            Mesh mesh = kind == FruitKind.Apple ? appleMesh : kind == FruitKind.Pear ? pearMesh : orangeMesh;
            Material mat = kind == FruitKind.Apple ? appleMat : kind == FruitKind.Pear ? pearMat : orangeMat;
            float normScale = Mathf.Max(0.05f, GetMeshScale(kind));
            int fruitLayer = LayerMask.NameToLayer("Fruit");

            for (int i = 0; i < spawnN; i++)
            {
                if (live.Count >= MAX_LIVE)
                {
                    var old = live[0];
                    live.RemoveAt(0);
                    if (old != null) Destroy(old.gameObject);
                }

                var go = new GameObject("PhysicsFruit");
                if (fruitLayer >= 0) go.layer = fruitLayer;
                Vector3 spread = new Vector3(
                    Random.Range(-1f, 1f) * (isOneHit ? 3.2f : 1.3f),
                    Random.Range(-0.8f, 1.4f),
                    Random.Range(-1f, 1f) * (isOneHit ? 3.2f : 1.3f)
                );
                go.transform.position = treeTop + spread;
                float mult = Random.Range(0.88f, 1.22f) * (isOneHit ? 1.15f : 1f);
                go.transform.localScale = Vector3.one * (normScale * mult);

                var mf = go.AddComponent<MeshFilter>();
                mf.sharedMesh = mesh != null ? mesh : Resources.GetBuiltinResource<Mesh>("Sphere.fbx");
                var mr = go.AddComponent<MeshRenderer>();
                mr.sharedMaterial = mat;

                var col = go.AddComponent<SphereCollider>();
                col.radius = 0.17f / normScale;
                col.sharedMaterial = bouncyMat;

                var rb = go.AddComponent<Rigidbody>();
                rb.mass = 0.24f;
                rb.linearDamping = 0.25f;
                rb.angularDamping = 0.4f;
                rb.collisionDetectionMode = CollisionDetectionMode.Continuous;
                float outAng = Random.Range(0f, Mathf.PI * 2f);
                float outSpd = (isOneHit ? 3.2f : 1.6f) + Random.Range(0f, isOneHit ? 4.8f : 2.5f);
                rb.linearVelocity = new Vector3(Mathf.Cos(outAng) * outSpd, Random.Range(1.8f, 4.6f), Mathf.Sin(outAng) * outSpd);
                rb.angularVelocity = Random.insideUnitSphere * 12f;

                var item = go.AddComponent<PhysicsFruitItem>();
                item.kind = kind;
                item.rb = rb;
                item.age = 0f;
                item.scoopAt = (isOneHit ? 0.95f : 0.62f) + Random.Range(0f, 0.72f);
                item.target = collector;
                item.baseScale = go.transform.localScale;
                item.audioRef = audioSystem;
                live.Add(item);
            }
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            for (int i = live.Count - 1; i >= 0; i--)
            {
                var item = live[i];
                if (item == null) { live.RemoveAt(i); continue; }

                item.age += dt;
                if (!item.scooping)
                {
                    // Prevent slipping under terrain if far from collider edge
                    float worldRad = 0.17f * (item.baseScale.y / Mathf.Max(0.05f, GetMeshScale(item.kind)));
                    float gY = WorldConfig.GetTerrainHeight(item.transform.position.x, item.transform.position.z) + worldRad;
                    if (item.transform.position.y < gY)
                    {
                        var p = item.transform.position;
                        p.y = gY;
                        item.transform.position = p;
                        if (item.rb.linearVelocity.y < 0f)
                            item.rb.linearVelocity = new Vector3(item.rb.linearVelocity.x * 0.85f, -item.rb.linearVelocity.y * 0.45f, item.rb.linearVelocity.z * 0.85f);
                    }

                    if (item.age >= item.scoopAt)
                    {
                        item.scooping = true;
                        item.scoopAge = 0f;
                        item.scoopStart = item.transform.position;
                        item.rb.isKinematic = true;
                        var c = item.GetComponent<Collider>();
                        if (c != null) c.enabled = false;
                    }
                }
                else
                {
                    item.scoopAge += dt;
                    float t = item.scoopAge / 0.36f;
                    if (t >= 1f || item.target == null)
                    {
                        live.RemoveAt(i);
                        Destroy(item.gameObject);
                        continue;
                    }
                    float ease = t * t * (3f - 2f * t);
                    Vector3 tgt = item.target.position + Vector3.up * 1.15f;
                    Vector3 p = Vector3.Lerp(item.scoopStart, tgt, ease);
                    p.y += Mathf.Sin(t * Mathf.PI) * 0.9f;
                    item.transform.position = p;
                    item.transform.localScale = item.baseScale * Mathf.Lerp(1f, 0.28f, ease);
                    item.transform.Rotate(360f * dt, 240f * dt, 0f);
                }
            }
        }
    }
}
