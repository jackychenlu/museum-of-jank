using System;

/// Lets the player jump for a moment after walking off a ledge.
public class CoyoteJump
{
    private readonly float grace;
    private float graceLeft;

    public CoyoteJump(float grace = 0.1f) { this.grace = grace; }

    /// Call once per physics step, before you move. True means: start the jump now.
    /// Unity: read the button in Update and hand it over in FixedUpdate.
    public bool Update(bool onFloor, bool jumpPressed, float dt)
    {
        graceLeft = onFloor ? grace : MathF.Max(0f, graceLeft - dt);
        if (!jumpPressed || graceLeft <= 0f) return false;
        graceLeft = 0f; // spend it, or one ledge gives two jumps
        return true;
    }
}
