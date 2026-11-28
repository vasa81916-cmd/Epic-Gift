#include <cmath>
#include <vector>
#include <algorithm>
#include <emscripten/emscripten.h>

struct Snowflake {
    float x;
    float y;
    float vx;
    float vy;
    float r;
    float alpha;
    float phase;
    float sway_speed;
};

struct RectCollider {
    float x;
    float y;
    float w;
    float h;
};

struct SpringButton {
    float scale = 1.0f;
    float velocity = 0.0f;
    float target = 1.0f;
};

static constexpr int MAX_FLAKES = 450;

static float g_width = 390.0f;
static float g_height = 844.0f;
static float g_elapsed = 0.0f;
static unsigned int g_rng_state = 20261128u;

static std::vector<Snowflake> g_flakes;
static std::vector<RectCollider> g_colliders;
static std::vector<SpringButton> g_springs;

static inline float fast_rand01() {
    g_rng_state = g_rng_state * 1664525u + 1013904223u;
    return static_cast<float>(g_rng_state & 0x00FFFFFFu) / static_cast<float>(0x01000000u);
}

static void reset_flake(Snowflake& f, bool random_y) {
    f.x = fast_rand01() * g_width;
    f.y = random_y ? (fast_rand01() * g_height - g_height) : (-12.0f - fast_rand01() * 35.0f);
    f.vx = (fast_rand01() - 0.5f) * 20.0f;
    f.vy = 32.0f + fast_rand01() * 65.0f;
    f.r = 1.4f + fast_rand01() * 2.8f;
    f.alpha = 0.38f + fast_rand01() * 0.58f;
    f.phase = fast_rand01() * 6.2831853f;
    f.sway_speed = 1.2f + fast_rand01() * 2.3f;
}

extern "C" {

EMSCRIPTEN_KEEPALIVE
void init_engine(float width, float height) {
    g_width = std::max(100.0f, width);
    g_height = std::max(100.0f, height);
    g_elapsed = 0.0f;
    g_flakes.resize(MAX_FLAKES);
    for (int i = 0; i < MAX_FLAKES; ++i) {
        reset_flake(g_flakes[i], true);
    }
    g_colliders.clear();
    g_springs.clear();
}

EMSCRIPTEN_KEEPALIVE
void resize_viewport(float width, float height) {
    g_width = std::max(100.0f, width);
    g_height = std::max(100.0f, height);
}

EMSCRIPTEN_KEEPALIVE
void clear_colliders() {
    g_colliders.clear();
}

EMSCRIPTEN_KEEPALIVE
void add_collider(float x, float y, float w, float h) {
    g_colliders.push_back({x, y, w, h});
}

EMSCRIPTEN_KEEPALIVE
int get_snow_stage() {
    if (g_elapsed < 60.0f) return 1;
    if (g_elapsed < 180.0f) return 2;
    return 3;
}

EMSCRIPTEN_KEEPALIVE
int get_active_flake_count() {
    int st = get_snow_stage();
    if (st == 1) return 85;
    if (st == 2) return 220;
    return MAX_FLAKES;
}

EMSCRIPTEN_KEEPALIVE
void step_snow(float dt, float pointer_x, float pointer_y, int pointer_active) {
    if (dt <= 0.0f) return;
    if (dt > 0.05f) dt = 0.05f;
    g_elapsed += dt;

    int st = get_snow_stage();
    int active_count = get_active_flake_count();
    float speed_mult = (st == 1) ? 0.75f : ((st == 2) ? 1.15f : 1.75f);
    float wind = std::sin(g_elapsed * 0.45f) * static_cast<float>(st * 18);

    for (int i = 0; i < active_count; ++i) {
        Snowflake& f = g_flakes[i];
        f.phase += f.sway_speed * dt;
        float vx = f.vx + wind + std::sin(f.phase) * (14.0f + st * 6.0f);
        float vy = f.vy * speed_mult;

        if (pointer_active != 0) {
            float dx = f.x - pointer_x;
            float dy = f.y - pointer_y;
            float dist = std::sqrt(dx * dx + dy * dy);
            if (dist < 75.0f && dist > 0.001f) {
                float push = ((75.0f - dist) / 75.0f) * 165.0f;
                vx += (dx / dist) * push;
                vy += (dy / dist) * push * 0.6f;
            }
        }

        float nx = f.x + vx * dt;
        float ny = f.y + vy * dt;

        for (const auto& c : g_colliders) {
            if (c.w > 0.0f && nx >= c.x && nx <= (c.x + c.w) && f.y <= c.y && ny >= c.y) {
                ny = c.y - 0.5f;
                nx += (nx < (c.x + c.w * 0.5f) ? -22.0f : 22.0f) * dt;
                break;
            }
        }

        if (nx < -40.0f) nx = g_width + 30.0f;
        else if (nx > g_width + 40.0f) nx = -30.0f;

        f.x = nx;
        f.y = ny;

        if (f.y > g_height + 10.0f) {
            reset_flake(f, false);
        }
    }
}

EMSCRIPTEN_KEEPALIVE
const float* get_flakes_ptr() {
    return g_flakes.empty() ? nullptr : &g_flakes[0].x;
}

EMSCRIPTEN_KEEPALIVE
int get_flake_stride_floats() {
    return static_cast<int>(sizeof(Snowflake) / sizeof(float));
}

EMSCRIPTEN_KEEPALIVE
int register_spring_button() {
    g_springs.push_back(SpringButton{});
    return static_cast<int>(g_springs.size() - 1);
}

EMSCRIPTEN_KEEPALIVE
void trigger_spring_impulse(int id, float target_scale, float impulse) {
    if (id < 0 || id >= static_cast<int>(g_springs.size())) return;
    SpringButton& s = g_springs[id];
    s.target = target_scale;
    s.velocity += impulse;
}

EMSCRIPTEN_KEEPALIVE
float step_spring(int id, float dt) {
    if (id < 0 || id >= static_cast<int>(g_springs.size())) return 1.0f;
    if (dt <= 0.0f) return g_springs[id].scale;
    if (dt > 0.05f) dt = 0.05f;
    SpringButton& s = g_springs[id];
    float force = (s.target - s.scale) * 260.0f;
    s.velocity = (s.velocity + force * dt) * std::exp(-14.0f * dt);
    s.scale += s.velocity * dt;
    return s.scale;
}

EMSCRIPTEN_KEEPALIVE
int roll_weighted_drop(const float* weights, int count) {
    if (!weights || count <= 0) return 0;
    float total = 0.0f;
    for (int i = 0; i < count; ++i) {
        if (weights[i] > 0.0f) total += weights[i];
    }
    if (total <= 0.0f) return static_cast<int>(fast_rand01() * count) % count;
    float r = fast_rand01() * total;
    for (int i = 0; i < count; ++i) {
        float w = std::max(0.0f, weights[i]);
        if (r < w) return i;
        r -= w;
    }
    return count - 1;
}

EMSCRIPTEN_KEEPALIVE
float calc_dice_multiplier(float chance_percent) {
    if (chance_percent < 1.0f) chance_percent = 1.0f;
    if (chance_percent > 98.0f) chance_percent = 98.0f;
    return std::floor((98.0f / chance_percent) * 100.0f) / 100.0f;
}

}
