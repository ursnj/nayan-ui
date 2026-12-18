INSERT INTO communities (id,name,description,owner,image) VALUES
  ('design-notes','Design Notes','A place for work in progress, little details, and thoughtful feedback.','demo_maya','pink-facade.jpg'),
  ('outside-club','Outside Club','Trails, weekend plans, and good reasons to step away from the screen.','demo_sam','lake-trail.jpg'),
  ('studio-hours','Studio Hours','Share how you work, what you are making, and what you learned this week.','demo_jordan','studio-desk.jpg');
INSERT INTO community_members VALUES
  ('design-notes','demo_alex'),('design-notes','demo_maya'),('design-notes','demo_jordan'),('design-notes','demo_priya'),
  ('outside-club','demo_sam'),('outside-club','demo_alex'),('outside-club','demo_nina'),('outside-club','demo_eli'),
  ('studio-hours','demo_jordan'),('studio-hours','demo_tessa'),('studio-hours','demo_maya');
INSERT INTO posts (id,author,body,image,community_id,created_at) VALUES
  ('seed-studio','demo_jordan','A quiet morning in the studio. I switched off notifications while I sketched the first version, and got further in an hour than I did all yesterday.','studio-desk.jpg','studio-hours',now()-interval '4 hours'),
  ('seed-cafe','demo_nina','What’s one habit that made your work feel more sustainable? Mine is taking a real lunch break, away from my desk.',NULL,NULL,now()-interval '3 hours'),
  ('seed-trail','demo_sam','We took the long way round this morning. Worth it for the still water and a few minutes of no signal.','lake-trail.jpg','outside-club',now()-interval '90 minutes'),
  ('seed-week','demo_alex','A tiny win for the week: our next design critique has a question for every person bringing work. Looking forward to a more focused conversation.',NULL,'design-notes',now()-interval '64 minutes'),
  ('seed-pink','demo_maya','Saved this for our color study. I love how much depth the facade gets from a single shade of pink and a few well-placed shadows.','pink-facade.jpg','design-notes',now()-interval '32 minutes');
INSERT INTO post_likes VALUES
  ('seed-pink','demo_nina'),('seed-pink','demo_jordan'),('seed-pink','demo_priya'),('seed-pink','demo_tessa'),
  ('seed-trail','demo_maya'),('seed-trail','demo_eli'),('seed-trail','demo_alex'),('seed-studio','demo_alex'),('seed-week','demo_priya');
INSERT INTO comments (id,post_id,author,body,created_at) VALUES
  ('seed-note-1','seed-pink','demo_jordan','The stairwell is doing as much work as the color here.',now()-interval '14 minutes'),
  ('seed-note-2','seed-trail','demo_nina','Saving this for the next clear weekend.',now()-interval '63 minutes');
INSERT INTO social_notifications (recipient,actor,kind,target,detail,event_key,created_at) VALUES
  ('demo_alex','demo_priya','like','seed-week','','',now()-interval '43 minutes'),
  ('demo_alex','demo_maya','chat','direct:demo_alex:demo_maya','Perfect. I’ll bring the updated designs. ☕','seed-demo-22',now()-interval '44 minutes'),
  ('demo_maya','demo_jordan','comment','seed-pink','The stairwell is doing as much work as the color here.','seed-note-1',now()-interval '14 minutes');
