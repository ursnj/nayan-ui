//! Author a skeleton for an already registered static model.

use super::model::{self, Model, VERTEX_FLOATS};
use super::skeleton::{Channel, ChannelKind, Clip, Joint, MAX_JOINTS, Node, Skeleton, Transform, node_order};
use glamx::{Mat4, Quat, Vec3, Vec4};
use gltf::animation::Interpolation;
use serde::Deserialize;
use std::collections::{HashMap, HashSet};
use std::sync::Arc;

#[derive(Deserialize)]
pub(crate) struct RigDefinition {
    joints: Vec<JointDefinition>,
    #[serde(default)]
    clips: Vec<ClipDefinition>,
    weights: Option<Vec<Vec<Influence>>>,
}

#[derive(Deserialize)]
struct JointDefinition {
    name: String,
    parent: Option<String>,
    position: [f32; 3],
}

#[derive(Deserialize)]
struct ClipDefinition {
    name: String,
    tracks: Vec<Track>,
}

#[derive(Deserialize)]
struct Track {
    joint: String,
    times: Vec<f32>,
    #[serde(default)]
    step: bool,
    #[serde(flatten)]
    values: TrackValues,
}

#[derive(Deserialize)]
#[serde(tag = "target", content = "values", rename_all = "camelCase")]
enum TrackValues {
    Translation(Vec<[f32; 3]>),
    Rotation(Vec<[f32; 4]>),
    Scale(Vec<[f32; 3]>),
}

#[derive(Deserialize)]
struct Influence {
    joint: String,
    weight: f64,
}

pub(crate) fn register(mesh: crate::MeshId, definition: RigDefinition) -> Result<crate::MeshId, String> {
    let model = model::get(mesh).ok_or("rigModel needs a registered model")?;
    if model.skeleton.is_some() {
        return Err("the model already has a skeleton".into());
    }
    let RigDefinition { joints, clips, weights } = definition;
    if joints.is_empty() || joints.len() > MAX_JOINTS {
        return Err(format!("a rig needs 1 to {MAX_JOINTS} joints"));
    }
    let mut names = HashMap::with_capacity(joints.len());
    let mut pivots = Vec::with_capacity(joints.len());
    for (index, joint) in joints.iter().enumerate() {
        let position = Vec3::from_array(joint.position);
        if joint.name.is_empty() || !position.is_finite() || names.insert(joint.name.as_str(), index).is_some() {
            return Err("joint names must be nonempty and unique, with finite positions".into());
        }
        pivots.push(position);
    }
    let nodes = joints
        .iter()
        .enumerate()
        .map(|(index, joint)| {
            let parent = joint.parent.as_deref().map(|name| find_joint(&names, name)).transpose()?;
            let translation = pivots[index] - parent.map_or(Vec3::ZERO, |p| pivots[p]);
            if !translation.is_finite() {
                return Err("joint offset is out of range".into());
            }
            Ok(Node {
                name: Some(joint.name.clone()),
                parent,
                rest: Transform {
                    translation,
                    rotation: Quat::IDENTITY,
                    scale: Vec3::ONE,
                },
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    let order = node_order(&nodes)?;
    let mut clip_names = HashSet::new();
    let mut animations = Vec::with_capacity(clips.len());
    for clip in clips {
        if clip.name.is_empty() || !clip_names.insert(clip.name.clone()) || clip.tracks.is_empty() {
            return Err("clips need unique names and at least one track".into());
        }
        let mut channels = Vec::with_capacity(clip.tracks.len());
        let mut targets = HashSet::new();
        let mut duration = 0.0f32;
        for track in clip.tracks {
            let node = find_joint(&names, &track.joint)?;
            let channel = track.channel(node, nodes[node].rest.translation)?;
            if !targets.insert((node, channel.kind as u8)) {
                return Err("a clip has multiple tracks for the same joint and target".into());
            }
            duration = duration.max(*channel.times.last().unwrap());
            channels.push(channel);
        }
        animations.push(Clip {
            name: clip.name,
            duration,
            channels,
        });
    }
    let skin = match weights {
        Some(weights) => explicit_weights(weights, model.vertices.len() / VERTEX_FLOATS, &names)?,
        None => nearest_weights(&model.vertices, &pivots),
    };
    let skeleton = Skeleton {
        nodes,
        order,
        joints: pivots
            .iter()
            .enumerate()
            .map(|(node, &p)| Joint {
                node,
                inverse: Mat4::from_translation(-p),
            })
            .collect(),
        clips: animations,
        normalization: Mat4::IDENTITY,
    };
    model::register(Model {
        vertices: model.vertices.clone(),
        indices: model.indices.clone(),
        half_extents: model.half_extents,
        texture: model.texture,
        skin,
        skeleton: Some(Arc::new(skeleton)),
    })
}

fn find_joint(names: &HashMap<&str, usize>, name: &str) -> Result<usize, String> {
    names.get(name).copied().ok_or_else(|| format!("unknown rig joint {name:?}"))
}

impl Track {
    fn channel(self, node: usize, rest: Vec3) -> Result<Channel, String> {
        let times = self.times;
        if times.is_empty() || times.iter().any(|t| !t.is_finite() || *t < 0.0) || times.windows(2).any(|t| t[1] <= t[0]) {
            return Err("track times must be finite, nonnegative and strictly increasing".into());
        }
        let (kind, values): (_, Vec<Vec4>) = match self.values {
            TrackValues::Translation(v) => (
                ChannelKind::Translation,
                v.into_iter().map(|p| (Vec3::from_array(p) + rest).extend(0.0)).collect(),
            ),
            TrackValues::Rotation(v) => (
                ChannelKind::Rotation,
                v.into_iter()
                    .map(|q| {
                        normalized_rotation(q)
                            .map(|q| Vec4::from_array(q.to_array()))
                            .ok_or("invalid track rotation")
                    })
                    .collect::<Result<_, _>>()?,
            ),
            TrackValues::Scale(v) => (ChannelKind::Scale, v.into_iter().map(|s| Vec3::from_array(s).extend(0.0)).collect()),
        };
        if values.len() != times.len() || values.iter().any(|v| !v.is_finite()) {
            return Err("track values must be finite and match the time count".into());
        }
        let interpolation = if self.step { Interpolation::Step } else { Interpolation::Linear };
        Ok(Channel {
            node,
            kind,
            interpolation,
            times,
            values,
        })
    }
}

pub(crate) fn normalized_rotation(q: [f32; 4]) -> Option<Quat> {
    let q = Vec4::from_array(q);
    let largest = q.abs().max_element();
    (q.is_finite() && largest > 0.0).then(|| Quat::from_array((q / largest).to_array()).normalize())
}

fn explicit_weights(weights: Vec<Vec<Influence>>, count: usize, names: &HashMap<&str, usize>) -> Result<Vec<f32>, String> {
    if weights.len() != count {
        return Err("supply weights for every model vertex".into());
    }
    let mut skin = Vec::with_capacity(count * 8);
    for weights in weights {
        if weights.is_empty() || weights.len() > 4 {
            return Err("each vertex needs one to four weighted joints".into());
        }
        let mut influences = [(0, 0.0); 4];
        for (i, influence) in weights.into_iter().enumerate() {
            let joint = find_joint(names, &influence.joint)?;
            if !influence.weight.is_finite() || influence.weight <= 0.0 || influences[..i].iter().any(|&(j, _)| j == joint) {
                return Err("vertex weights must be positive and use distinct joints".into());
            }
            influences[i] = (joint, influence.weight);
        }
        write_weights(&mut skin, influences);
    }
    Ok(skin)
}

fn nearest_weights(vertices: &[f32], pivots: &[Vec3]) -> Vec<f32> {
    let mut skin = Vec::with_capacity(vertices.len() / VERTEX_FLOATS * 8);
    let pivots: Vec<_> = pivots.iter().map(|p| p.as_dvec3()).collect();
    for vertex in vertices.chunks_exact(VERTEX_FLOATS) {
        let point = glamx::DVec3::new(vertex[0] as f64, vertex[1] as f64, vertex[2] as f64);
        let mut nearest = [(0, f64::INFINITY); 4];
        for (i, &pivot) in pivots.iter().enumerate() {
            let distance = point.distance_squared(pivot);
            let position = nearest.partition_point(|&(_, d)| d <= distance);
            if position < nearest.len() {
                nearest[position..].rotate_right(1);
                nearest[position] = (i, distance);
            }
        }
        let closest = nearest[0].1;
        let blend = nearest.map(|(joint, distance)| {
            let weight = if closest == 0.0 {
                if distance == 0.0 { 1.0 } else { 0.0 }
            } else {
                closest / distance
            };
            (joint, weight)
        });
        write_weights(&mut skin, blend);
    }
    skin
}

fn write_weights(skin: &mut Vec<f32>, influences: [(usize, f64); 4]) {
    let largest = influences.iter().map(|&(_, w)| w).fold(0.0, f64::max);
    let normalized = influences.map(|(_, weight)| weight / largest);
    let total: f64 = normalized.iter().sum();
    skin.extend(influences.map(|(joint, _)| joint as f32));
    skin.extend(normalized.map(|weight| (weight / total) as f32));
}
