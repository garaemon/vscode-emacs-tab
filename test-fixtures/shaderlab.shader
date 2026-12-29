Shader "Custom/Tint" {
    Properties {
        _Color ("Color", Color) = (1, 1, 1, 1)
        _MainTex ("Texture", 2D) = "white"
    }
    SubShader {
        Tags { "RenderType" = "Opaque" }
        Pass {
        }
        // Draw both sides.
        Pass {
            Cull Off
            ZWrite On
        }
    }
    FallBack "Diffuse"
}
