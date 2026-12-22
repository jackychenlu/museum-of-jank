using System;

public static class CameraFollow
{
    /// Move the camera towards its target at the same pace on every machine.
    /// sharpness is per second. 6.32 feels like "lerp by 0.1 at 60 fps".
    /// Unity: call it from LateUpdate with Time.deltaTime, once per axis.
    public static float Follow(float camera, float target, float sharpness, float dt)
    {
        return target + (camera - target) * MathF.Exp(-sharpness * dt);
    }
}
