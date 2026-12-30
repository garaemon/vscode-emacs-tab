cbuffer Camera : register(b0)
{
    float4x4 viewProjection;
    int mode;
};

struct VertexInput
{
    float3 position : POSITION;
    float2 uv : TEXCOORD0;
};

Texture2D colorTexture : register(t0);
SamplerState colorSampler : register(s0);

// Darken the pixels outside the threshold.
float4 ShadePixel(float2 uv : TEXCOORD0) : SV_TARGET
{
    float4 color = colorTexture.Sample(colorSampler, uv);
    for (int i = 0; i < 4; i++) {
        color.rgb *= 0.9;
    }
    switch (mode)
    {
        case 0:
            color.r = 1;
            break;
        default:
            break;
    }
    if (color.a < 0.5) {
        discard;
    } else {
        color.a = 1;
    }
    return color;
}
