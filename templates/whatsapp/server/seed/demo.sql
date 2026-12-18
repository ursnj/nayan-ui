-- Local demonstration records. App accounts use the documented dummy demo password.
INSERT INTO accounts (id, name, bio, password_hash) VALUES
  ('demo_alex', 'Alex Morgan', 'Product designer. Usually near a coffee shop.', 'cd9f00b400e291a1665153d79cda6a84:02c7284995b23f1e6e449770249eadd562cd1762fb94db54ffa549cd9908202dfbb94eb81b078a1d9705fc4e4f5f81d2547221d3cba66b9691a562f720b0f3bd'),
  ('demo_maya', 'Maya Chen', 'Designing calmer tools for busy people.', '0cb8c121222701451781c322de689c37:b5bc6d0e009ef8ab19423c949cdf449e39700abf89af24f1af50fcdebe7cb6d2d67a12a82521045a65112571b0cb116583f5cde4343ec69000b6824d4642c326'),
  ('demo_jordan', 'Jordan Lee', 'Engineering, typography, and the occasional hike.', '53b1c0eac2afa0a1b00f95a85f6e0ab9:bc1a30a6586a0d6e049e503b19cf3dd97e3aaf1ff46ba0415b0b032f515897e8c8cf56b905b419331944aa8088d85b2fdf1fdd48cef633c686d19a943d9e691a'),
  ('demo_nina', 'Nina Patel', 'Available for quick feedback.', '408f3f117448ce1e0e69c4c46f21e2d3:4ccf8a33067f93dd2ee4f4bae60b84e520706fa64c9c4cfb324da263520c9a6b098b8595fbf6bd72fe0d3a19175b5e0efcaead383dc8d153a645bf3e5d2c05fb'),
  ('demo_eli', 'Eli Brooks', 'Island time, even on a Tuesday.', '7c341404394dfe91c875a058b4db0665:43a015b74fab912a2a8a45d37bf38d8d4d7f071850de063a76827c62901652556718580d31ae43698461d17f0e09181b2ee39e4a4cfbb01c89b4da1978fa2f10'),
  ('demo_priya', 'Priya Shah', 'Research and strategy.', '089926b481ee31d201ac402f44047347:21c8ac00075c0334902a00ea2e31d51b99b55aeb407e89246a2134d3d6741786bf6b3a74ae8bd89f401fd1488731f5968e7825abf1cd77ef012d9ebfbaf6a22e'),
  ('demo_sam', 'Sam Rivera', 'Working on the next little thing.', 'f244679faa3bd77e52e7fa1ebdcd4c92:29ee08629a98bb025e25b4b316a733b2653fdd58499be69b90a0237b74924da06c7d68de9c23e14eae50768e1a2ee1ea35f08e597d5f41a87226af19e0abb228'),
  ('demo_tessa', 'Tessa Greene', 'Big fan of written updates.', '636641dcab1d63b79b77755af57b560b:45e968357e13348fe5306436cdd864495cd0678efd06283338f910b8ea18e09f8a2132b601f535e384be2706a199a53f73864ff2c4f5094432b898e16b88e2d1');

INSERT INTO rooms (id, name) VALUES
  ('direct:demo_alex:demo_maya', NULL),
  ('demo:design', 'Design team'),
  ('direct:demo_alex:demo_jordan', NULL),
  ('demo:weekend', 'Weekend plans'),
  ('direct:demo_alex:demo_nina', NULL),
  ('direct:demo_alex:demo_priya', NULL),
  ('direct:demo_alex:demo_tessa', NULL),
  ('demo:studio', 'Studio crew');

INSERT INTO room_members (room_id, account_id) VALUES
  ('direct:demo_alex:demo_maya', 'demo_alex'),
  ('direct:demo_alex:demo_maya', 'demo_maya'),
  ('demo:design', 'demo_alex'),
  ('demo:design', 'demo_maya'),
  ('demo:design', 'demo_jordan'),
  ('demo:design', 'demo_priya'),
  ('direct:demo_alex:demo_jordan', 'demo_alex'),
  ('direct:demo_alex:demo_jordan', 'demo_jordan'),
  ('demo:weekend', 'demo_alex'),
  ('demo:weekend', 'demo_eli'),
  ('demo:weekend', 'demo_sam'),
  ('demo:weekend', 'demo_nina'),
  ('direct:demo_alex:demo_nina', 'demo_alex'),
  ('direct:demo_alex:demo_nina', 'demo_nina'),
  ('direct:demo_alex:demo_priya', 'demo_alex'),
  ('direct:demo_alex:demo_priya', 'demo_priya'),
  ('direct:demo_alex:demo_tessa', 'demo_alex'),
  ('direct:demo_alex:demo_tessa', 'demo_tessa'),
  ('demo:studio', 'demo_alex'),
  ('demo:studio', 'demo_maya'),
  ('demo:studio', 'demo_tessa'),
  ('demo:studio', 'demo_sam'),
  ('demo:studio', 'demo_eli');

INSERT INTO messages (id, room_id, sender, body, sent_at) VALUES
  ('seed-demo-1', 'demo:studio', 'demo_sam', 'Has anyone used the new meeting room on the third floor?', now() - interval '8500 minutes'),
  ('seed-demo-2', 'demo:studio', 'demo_tessa', 'Yes! Great light, very questionable chairs.', now() - interval '8470 minutes'),
  ('seed-demo-3', 'direct:demo_alex:demo_tessa', 'demo_tessa', 'Thanks for the notes earlier. That cleared up a lot.', now() - interval '7200 minutes'),
  ('seed-demo-4', 'direct:demo_alex:demo_priya', 'demo_alex', 'Can I get your take on the research outline tomorrow?', now() - interval '3000 minutes'),
  ('seed-demo-5', 'direct:demo_alex:demo_priya', 'demo_priya', 'Yep, I have some space after the morning review.', now() - interval '2890 minutes'),
  ('seed-demo-6', 'direct:demo_alex:demo_nina', 'demo_nina', 'I put the reference photos in the project folder.', now() - interval '1390 minutes'),
  ('seed-demo-7', 'direct:demo_alex:demo_nina', 'demo_alex', 'Perfect, I’ll pull the ones we need for the deck.', now() - interval '1320 minutes'),
  ('seed-demo-8', 'demo:weekend', 'demo_eli', 'Coffee and a walk on Saturday?', now() - interval '940 minutes'),
  ('seed-demo-9', 'demo:weekend', 'demo_nina', 'I’m in if we go around ten.', now() - interval '900 minutes'),
  ('seed-demo-10', 'demo:weekend', 'demo_sam', 'Let’s meet by the east gate then.', now() - interval '870 minutes'),
  ('seed-demo-11', 'direct:demo_alex:demo_jordan', 'demo_alex', 'Did the test build make it through CI?', now() - interval '250 minutes'),
  ('seed-demo-12', 'direct:demo_alex:demo_jordan', 'demo_jordan', 'Yep, it’s up now. I’ll keep an eye on it this afternoon.', now() - interval '228 minutes'),
  ('seed-demo-13', 'demo:design', 'demo_jordan', 'The shared components are ready for review.', now() - interval '160 minutes'),
  ('seed-demo-14', 'demo:design', 'demo_priya', 'I’ll check the onboarding screens before the handoff.', now() - interval '142 minutes'),
  ('seed-demo-15', 'demo:design', 'demo_maya', 'Thanks! I added the latest screenshots to the review.', now() - interval '116 minutes'),
  ('seed-demo-16', 'direct:demo_alex:demo_maya', 'demo_maya', 'Hey Alex! Did you get a chance to look at the new layouts?', now() - interval '68 minutes'),
  ('seed-demo-17', 'direct:demo_alex:demo_maya', 'demo_alex', 'I did. The simpler navigation feels much easier to use.', now() - interval '65 minutes'),
  ('seed-demo-18', 'direct:demo_alex:demo_maya', 'demo_maya', 'That’s good to hear. I tightened up the empty states based on your notes too.', now() - interval '62 minutes'),
  ('seed-demo-19', 'direct:demo_alex:demo_maya', 'demo_alex', 'Nice. Can we take a look at those together later?', now() - interval '55 minutes'),
  ('seed-demo-20', 'direct:demo_alex:demo_maya', 'demo_maya', 'Of course. I’m free after lunch.', now() - interval '51 minutes'),
  ('seed-demo-21', 'direct:demo_alex:demo_maya', 'demo_alex', 'Great, let’s do 2:30 if that works for you.', now() - interval '47 minutes'),
  ('seed-demo-22', 'direct:demo_alex:demo_maya', 'demo_maya', 'Perfect. I’ll bring the updated designs. ☕', now() - interval '44 minutes');

UPDATE room_members SET read_sequence = COALESCE((SELECT max(sequence) FROM messages WHERE room_id=room_members.room_id), 0) WHERE account_id LIKE 'demo_%' AND room_id NOT IN ('direct:demo_alex:demo_maya', 'demo:design');
