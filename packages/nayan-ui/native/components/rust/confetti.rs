use super::*;

struct Piece {
    center: Pos2,
    size: f32,
    angle: f32,
    flip: f32,
    opacity: f32,
}

fn noise(seed: u32) -> f32 {
    let seed = (seed ^ (seed >> 16)).wrapping_mul(0x7feb_352d);
    let seed = (seed ^ (seed >> 15)).wrapping_mul(0x846c_a68b);
    ((seed ^ (seed >> 16)) >> 8) as f32 / 16_777_215.
}

fn piece(rect: Rect, run: u64, index: usize, progress: f32) -> Piece {
    let seed = (run as u32).wrapping_mul(0x9e37_79b9).wrapping_add((index as u32).wrapping_mul(17));
    let sample = |offset| noise(seed.wrapping_add(offset));
    let delay = sample(0) * 0.08;
    let age = ((progress - delay) / (1. - delay)).clamp(0., 1.);
    let spread = sample(1) * 2. - 1.;
    let phase = sample(2) * std::f32::consts::TAU;
    let lift = (0.28 + sample(3) * 0.34) * (1. - (-6. * age).exp());
    let fall = (0.63 + sample(4) * 0.44) * age * age;
    let drift = 0.025 * ((age * 9. + phase).sin() - phase.sin());
    let x = spread * (0.02 + 0.40 * (1. - (-4. * age).exp())) + drift;
    let y = 0.62 - lift + fall;
    let fade = 0.55 + sample(5) * 0.24;
    Piece {
        center: Pos2::new(rect.center().x + x * rect.width(), rect.top() + y * rect.height()),
        size: (rect.width().min(rect.height()) * 0.025).clamp(2.4, 5.8) * (0.65 + sample(6) * 0.7),
        angle: phase + (sample(7) - 0.5) * 25. * age,
        flip: (phase + age * (10. + sample(8) * 17.)).cos(),
        opacity: (age * 24.).min(1.) * ((1. - age) / (1. - fade)).min(1.),
    }
}

impl ComponentDocument {
    pub(super) fn paint_confetti(&mut self, painter: &egui::Painter, node: &Node, rect: Rect) {
        let run = node.props["run"].as_u64().unwrap_or(0);
        if run == 0 {
            return;
        }
        let state = self.confetti.entry(node.id.clone()).or_insert((run, self.elapsed));
        if state.0 != run {
            *state = (run, self.elapsed);
        }
        let duration = numeric(&node.props, &["duration"], 1.4).clamp(0.1, 10.);
        let lifetime = if self.reduced_motion { duration.min(0.2) } else { duration };
        let elapsed = self.elapsed - state.1;
        if elapsed >= lifetime {
            return;
        }
        let progress = if self.reduced_motion {
            painter
                .ctx()
                .request_repaint_after(std::time::Duration::from_secs_f64(lifetime - elapsed));
            0.35
        } else {
            painter.ctx().request_repaint();
            (elapsed / duration) as f32
        };
        let defaults = ["accent", "success", "warning", "danger"].map(|token| self.palette.get(token));
        let colors: Vec<_> = node.props["confettiColors"]
            .as_array()
            .map(|values| values.iter().filter_map(|v| v.as_str().and_then(theme::parse_color)).collect())
            .unwrap_or_default();
        let colors = if colors.is_empty() { &defaults[..] } else { &colors[..] };
        let count = numeric(&node.props, &["count"], 24.).clamp(1., 128.) as usize;
        for index in 0..count {
            let piece = piece(rect, run, index, progress);
            if piece.opacity == 0. {
                continue;
            }
            let color = colors[index % colors.len()].gamma_multiply(piece.opacity);
            if index % 5 == 0 {
                painter.circle_filled(piece.center, piece.size * 0.63, color);
                continue;
            }
            let (sin, cos) = piece.angle.sin_cos();
            let width = piece.size * (0.22 + 0.78 * piece.flip.abs());
            let height = piece.size * 1.55;
            let corners = if index % 5 == 1 {
                [(0., -height), (width, 0.), (0., height), (-width, 0.)]
            } else {
                [(-width, -height), (width, -height), (width, height), (-width, height)]
            };
            let points = corners
                .into_iter()
                .map(|(dx, dy)| piece.center + egui::vec2(dx * cos - dy * sin, dx * sin + dy * cos))
                .collect();
            painter.add(egui::Shape::convex_polygon(points, color, egui::Stroke::NONE));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pieces_spread_rise_and_fade_before_the_run_ends() {
        let rect = Rect::from_min_size(Pos2::ZERO, egui::vec2(320., 180.));
        let extent = |progress| {
            (0..32).fold(Rect::NOTHING, |bounds, index| {
                let center = piece(rect, 1, index, progress).center;
                bounds.union(Rect::from_min_max(center, center))
            })
        };
        let launch = extent(0.);
        let burst = extent(0.35);
        assert!(launch.width() < rect.width() * 0.05);
        assert!(burst.width() > rect.width() * 0.5);
        assert!(burst.bottom() < launch.top());
        assert!(extent(0.85).top() > burst.top());
        assert!(piece(rect, 1, 0, 0.9).opacity < piece(rect, 1, 0, 0.35).opacity);
        assert_eq!(piece(rect, 1, 0, 1.).opacity, 0.);
    }

    #[test]
    fn a_run_keeps_its_clock_across_updates_restarts_explicitly_and_releases_on_unmount() {
        let mut doc = ComponentDocument::default();
        let tree = |run| json!([{"id":"confetti","kind":"NConfetti","props":{"run":run,"width":300,"height":400}}]);
        doc.set_tree(&tree(1)).unwrap();
        doc.frame(300., 400., 1.).drop_without_applying_deltas();
        let started = doc.confetti["confetti"].1;
        for _ in 0..10 {
            doc.frame(300., 400., 1.).drop_without_applying_deltas();
        }
        doc.set_tree(&tree(1)).unwrap();
        doc.frame(300., 400., 1.).drop_without_applying_deltas();
        assert_eq!(doc.confetti["confetti"].1, started);
        doc.set_tree(&tree(2)).unwrap();
        doc.frame(300., 400., 1.).drop_without_applying_deltas();
        assert!(doc.confetti["confetti"].1 > started);
        doc.set_tree(&json!([])).unwrap();
        assert!(doc.confetti.is_empty());
    }
}
