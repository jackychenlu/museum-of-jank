using System;

/// Remembers a jump press for a moment, so pressing just before landing still counts.
public class JumpBuffer
{
    private readonly float window;
    private float left;

    public JumpBuffer(float window = 0.12f) { this.window = window; }

    /// Call once per physics step. True means: start the jump now.
    public bool Update(bool canJump, bool jumpPressed, float dt)
    {
        left = jumpPressed ? window : MathF.Max(0f, left - dt);
        if (!canJump || left <= 0f) return false;
        left = 0f; // one press, one jump
        return true;
    }
}
