# Demo script: one lesson through five roles

> **Out of date.** The demo story in the app changed. Use [demo-story.md](demo-story.md).

**Lesson:** "Events: Make It React" (Stage 1 · Part 3 · Lesson 5 · Grade 6 · 50 min · v1.0)
**Class:** Cedar Hill Public School · Grade 6A (Tuesdays 08:00, computer lab)
**People:** Yasmin Awad (Curriculum Manager), Maya Saleh (Project Manager), Hiba Sleiman (Teacher Trainer), Rima Khalil (Teacher), Lea Haddad and Lara (student pair)
**Prototype date:** Tuesday 17 November 2026

All data is fictional and saved in this browser. The assistant is scripted. It does not call an AI service.

## Before you start

1. Open the platform (for example `http://localhost:5180/studio`).
2. In the dark prototype bar, click **Reset demo**, then confirm. The **Demo story** button should show **0/8**.
3. Keep the **Demo story** list at hand while presenting. Each step ticks itself from the shared data, and **Go** switches to that role and opens the right page.

The five workspaces are also one click away in the bar: Curriculum · Programme · Trainer · Teacher · Student.

## The story (about 15 minutes)

### 1. Curriculum Manager: review and publish (3 min)

Demo story → step 1 → **Go**. You land on Lesson Studio → Review.

- Point out the **Review comments**: one from the School Upskilling Manager about timing, one from the trainer about the warm-up cards. Each links to its activity. Click **Mark resolved** on both.
- Optional: switch to **Student Portal** and **Teacher Portal** previews.
- Optional, to show the studio:
  - **Design the experience**: the eight experience types are listed as "Experiences in this lesson", and every card carries its type. Under a phase, **Add an experience** opens the menu of eight.
  - **Plan**: the **Co-author** button (marked “Simulated suggestion”; no AI model is connected) suggests a lesson plan or an activity for a goal. You add it section by section or discard it, and every accepted change can be undone.
- Go to **Approve & publish**. The readiness checks pass. Click **Approve**, then **Publish**.
- The demo story ticks to 1/8. The Curriculum home pipeline now shows the lesson under Published.

### 2. Project Manager: assign it to Grade 6A (2 min)

Demo story → step 2 → **Go**. You land on Programme → Curriculum delivery.

- Optional, before assigning: click **Overview** in the sidebar. Needs attention lists "New lesson to assign: L5 · Events: Make It React". Then click **Curriculum delivery** in the sidebar to come back. The item disappears once the lesson is assigned.
- Under **Lessons to assign**, select the chip **Cedar Hill Public School · Grade 6A**. Keep the date (Thu 19 Nov), then click **Assign to 1 class**. The date is an extra session: 6A's usual Tuesday slot is already taken by Classroom Buddy, so the session keeps the class's usual time (08:00, computer lab) on Thursday.
- This schedules the session at the class's usual time and fixes v1.0 for that class. The version table below shows which version each class teaches.

### 3. Teacher Trainer: prepare the teacher (2 min)

Demo story → step 3 → **Go**. You land on the Trainer home.

- **Lessons coming up for your teachers** shows L5 for Rima on Thu 19 Nov, marked **New lesson**.
- Click **Prepare Rima**. The note is drafted from the lesson's activities and materials and can be edited. Click **Send to Rima**. The row now says "Prep note sent".

### 4. Teacher: prepare and open the lesson (2 min)

Demo story → step 4 → **Go**. You land on the lesson in the Teacher Portal.

- Optional: start from the Teacher home instead. "Coming up" shows the lesson. Needs your attention shows **Prep note for Events: Make It React**, which opens Prepare.
- **Prepare** shows Hiba's note under My prep notes. **Teaching guide** shows who leads each activity and what students see.
- Next to **Gr 6A v1.0**, click **Open for students?**. The lesson is now open for the class.

### 5. Students: Lea & Lara do the lesson (3 min)

Demo story → step 5 → **Go**. The Student Portal opens as Lea.

- If the page asks **Who is at this laptop?** (always on a fresh browser): tap **Lea & Lara**, keep both names ticked, then click **Start learning**. After that the header shows "Lea & Lara · Change".
- Click **Start lesson** and move through the lesson with **Done, next**:
  - Teacher-led parts (explanation, events game, teacher demo).
  - **Trigger the events**: click Button A, Button B, Shake and Logo.
  - **Predict: which button?**: answer "The heart shows" first, to show feedback, then "Nothing happens". This also gives the Curriculum Manager a "hardest question" in step 8.
  - **Try it in the simulator** and **Build a reaction badge**: each has **Open MakeCode**, which opens the real MakeCode site in a new tab (needs internet). Clicking it is optional; nothing comes back from MakeCode.
  - **Put the program in order**: tap Wait for an event → Button A is pressed → Run the blocks → Wait for the next event, then **Check my order**.
  - **Events around you**: write one sentence and click **Save our answer**.
- The lesson page shows **Lesson complete**.

### 6. Teacher: review the pairs' answers (1 min)

Demo story → step 6 → **Go**. Class 6A → Learning, already on L5.

- Per activity: who is where. "What did the pairs understand" shows the question Lea & Lara first got wrong and then corrected, with the curriculum explanation.
- Under **Events around you**, click **Review 1 answer**, then **Understood**.

### 7. Teacher: send feedback to the curriculum team (1 min)

Demo story → step 7 → **Go**. On the lesson, click **Suggest an improvement**. Choose **Timing** and write, for example: "Most pairs needed 15 minutes for the reaction badge; downloading was slow." Then click **Send**.

### 8. Curriculum Manager: classroom evidence into the next version (1 min)

Demo story → step 8 → **Go**. Lesson Studio → Review → **From classrooms**.

- **How pairs answered**: answers across classes, the percentage right first time, and the hardest question. There are no individual scores.
- **Feedback from teachers and trainers**: Rima's note. Click **Plan it in the next version**. The note becomes a review comment for the next version and the feedback is marked planned. Rima sees the status.
- The demo story shows **8/8**. The loop is closed: classroom evidence goes back into curriculum development.

## If something goes wrong

- A step doesn't tick: the story reads the shared data. Check that the right class (Grade 6A at Cedar Hill) was used.
- Start again: **Reset demo** in the bar.
- Wrong person shown: use the workspace buttons in the bar, or **Go** in the Demo story. The persona switches automatically.
- From a lesson page, the workspace buttons keep the lesson in view (for example, Programme opens Curriculum delivery). Use the sidebar to reach a workspace's home page.
- Reset demo does not forget which pair sits at the laptop. To show the pair choice again, click **Change** next to the pair name ("Change who is at this laptop").
