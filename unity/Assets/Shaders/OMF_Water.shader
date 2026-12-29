Shader "OneMillionFruit/Water"
{
    Properties
    {
        _NormalMap ("Water Normal", 2D) = "bump" {}
        _ShallowColor ("Shallow Teal", Color) = (0.14, 0.42, 0.46, 0.88)
        _DeepColor ("Deep Blue-Green", Color) = (0.04, 0.14, 0.22, 0.96)
        _SkyTint ("Horizon Reflection Tint", Color) = (0.95, 0.65, 0.42, 1)
        _FoamColor ("Foam Color", Color) = (0.94, 0.95, 0.96, 1)
        _WaveSpeed ("Wave Speed", Range(0.02, 0.4)) = 0.08
    }

    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" "RenderPipeline"="UniversalPipeline" }
        Blend SrcAlpha OneMinusSrcAlpha
        ZWrite Off

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fog

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            TEXTURE2D(_NormalMap);
            SAMPLER(sampler_NormalMap);

            CBUFFER_START(UnityPerMaterial)
                float4 _NormalMap_ST;
                float4 _ShallowColor;
                float4 _DeepColor;
                float4 _SkyTint;
                float4 _FoamColor;
                float _WaveSpeed;
            CBUFFER_END

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                float fogCoord : TEXCOORD2;
            };

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionWS = TransformObjectToWorld(v.positionOS.xyz);
                o.positionWS.y += sin(o.positionWS.x * 0.25 + _Time.y * 1.4) * 0.05 + cos(o.positionWS.z * 0.22 + _Time.y * 1.1) * 0.04;
                o.positionCS = TransformWorldToHClip(o.positionWS);
                o.uv = v.uv;
                o.fogCoord = ComputeFogFactor(o.positionCS.z);
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                float2 uv1 = i.positionWS.xz * 0.055 + float2(_Time.y * _WaveSpeed, _Time.y * _WaveSpeed * 0.65);
                float2 uv2 = i.positionWS.xz * 0.085 - float2(_Time.y * _WaveSpeed * 0.72, -_Time.y * _WaveSpeed * 0.45);
                float3 n1 = UnpackNormal(SAMPLE_TEXTURE2D(_NormalMap, sampler_NormalMap, uv1));
                float3 n2 = UnpackNormal(SAMPLE_TEXTURE2D(_NormalMap, sampler_NormalMap, uv2));
                float3 N = normalize(float3((n1.x + n2.x) * 0.5, 1.0, (n1.y + n2.y) * 0.5));

                float3 V = normalize(GetWorldSpaceViewDir(i.positionWS));
                float fresnel = pow(1.0 - saturate(dot(N, V)), 3.2);
                float distRim = length(i.uv - 0.5) * 2.0;

                half3 waterCol = lerp(_DeepColor.rgb, _ShallowColor.rgb, saturate(distRim * 0.85));
                half3 refl = lerp(_SkyTint.rgb, SampleSH(reflect(-V, N)), 0.45);
                half3 col = lerp(waterCol, refl, fresnel * 0.78);

                Light mainLight = GetMainLight();
                float3 H = normalize(mainLight.direction + V);
                float spec = pow(saturate(dot(N, H)), 140.0) * 2.4;
                col += mainLight.color * spec;

                float foamNoise = sin(distRim * 22.0 - _Time.y * 2.4 + n1.x * 4.0) * 0.5 + 0.5;
                float shoreFoam = smoothstep(0.84, 0.98, distRim) * smoothstep(0.32, 0.85, foamNoise);
                col = lerp(col, _FoamColor.rgb, shoreFoam * 0.72);

                col = MixFog(col, i.fogCoord);
                return half4(col, lerp(0.86, 0.98, fresnel));
            }
            ENDHLSL
        }
    }
}
