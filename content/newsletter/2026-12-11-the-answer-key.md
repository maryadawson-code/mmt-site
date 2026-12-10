---
title: "The Answer Key"
date: 2026-12-11
slug: the-answer-key
description: "A notice posted December 3 asks industry to help the Walter Reed Army Institute of Research and Vanderbilt teach a model to recognize adjustment disorder, the most frequently diagnosed mental health condition in the active-duty force, from records the Military Health System already keeps. Responses are due December 17. Followed forward, the notice shows how the next clinical AI could reach a military exam room, and what it will be graded against on the way."
author: "Mary Womack"
category: deep-dive
visibility: public
tags:
  - "artificial intelligence"
  - "clinical decision support"
  - "behavioral health"
  - "adjustment disorder"
  - "WRAIR"
  - "Military Health System"
  - "MHS GENESIS"
  - "suicide prevention"
  - "sources sought"
  - "federal acquisition"
agencies:
  - "DHA"
  - "Army"
  - "DoW"
canonical_url: "https://missionmeetstech.com/newsletter/the-answer-key/"
source: claude_newsletter_project
capture_corner_teaser: "This issue follows one research notice from a contracting office toward the exam room. This week's Capture Corner reads the same notice as a buy: its terms item by item, the response rules for December 17, the partner's federal award history, the two acquisition structures that fit the text, the contractor tasks still open, and the calendar through March 2030. It lives behind the paywall at missionmeetstech.com/pricing."
capture_corner:
  - "Pull the current attachment from SAM.gov before you write a word. The December 3 file was replaced on December 4 with a larger one, and the notice bars questions to the contracting office, so the current file is the only guidance you get. Responses are due by 10:00 a.m. Eastern on December 17, by email, in no more than five pages of 12-point type."
  - "Decide which structure you are responding to and make sure the response survives the other one. A directed award to Vanderbilt University Medical Center and a competed prime that works with VUMC both fit the posted text. Compute and the core modeling team are spoken for, so the open tasks are research agreements and approvals, variable engineering, external validation, the two concept documents, and the code for the intervention study. Pick the one you can evidence in five pages."
  - "Read the three Vanderbilt papers the fellowship listing cites, the ADNM-20-MIL evaluation and its trial record, and DoD Instruction 1332.14's provisions on mental health separations. Then settle inside your team which Military Health System data agreements and review board approvals you hold, where you would validate externally with sensitivity reported at the operating threshold, and in which record environment your code would run. Watch the notice ID on SAM.gov: a justification, a solicitation, or a set-aside determination is the next signal."
---

![A paper form on an olive green clipboard, held at the top by a metal clip. Two translucent grading overlays, one light teal and one navy, lie across the form, each punched with rows of round holes. Under the navy sheet, one circle is filled in red.](/images/newsletter/2026-12-11/cover-the-answer-key.png)

# The Answer Key

*A notice posted December 3 asks industry to help the Walter Reed Army Institute of Research and Vanderbilt teach a model to recognize adjustment disorder, the most frequently diagnosed mental health condition in the active-duty force, from records the Military Health System already keeps. Responses are due December 17. Followed forward, the notice shows how the next clinical AI could reach a military exam room, and what it will be graded against on the way.*

Friends,

The Army's data describe two soldiers. One is in the first four years of an enlistment, and sometime in the past month a clinician entered a code in the record for trouble in a marriage. The other is a senior noncommissioned officer somewhere between year 17 and year 20, with retirement in view. A study of Regular Army enlisted soldiers published in June found those were the two points in a career when a first diagnosis of adjustment disorder was most likely. For 63.7 percent of the soldiers who received one, it was the first mental health diagnosis of their service. [1]

Adjustment disorder is the diagnosis for someone struggling after a specific stressor, with symptoms that are real and fall short of another disorder. It is the most frequently diagnosed mental health condition among active-duty service members, at 27.3 percent of new mental health diagnoses from 2021 through 2025. [2][3] What follows it splits three ways. In a study of 10,720 service members with a new diagnosis, 43.7 percent carried no diagnosis at follow-up, 8.9 percent had the chronic form, and 24.3 percent had been moved to a different psychiatric diagnosis. [4] Earlier Army research found that soldiers with the diagnosis carry a suicide risk nearly five times higher. [1]

At the first visit, a provider with a full schedule cannot see which of those roads the soldier across the desk is on.

On December 3 the Defense Health Agency's medical research contracting office at Fort Detrick posted a request for help building something that might. Its subject line reads "Artificial Intelligence Machine Learning Tool to Predict Adjustment Disorder (AjD) with Vanderbilt." The work belongs to the Walter Reed Army Institute of Research's western branch, WRAIR-West, at Joint Base Lewis-McChord. The request describes an algorithm that reads records the Military Health System already keeps, estimates which service members have the condition, and shows "differential diagnostic performance relative to related conditions" such as PTSD. It names "diagnostic decision complexity" and "high provider burden" as what stands in the way today. DefenseScoop reported the notice on December 7. Responses are due December 17 in no more than five pages, the base year would start March 22, 2027, and no dollar figure is published. [2][5]

The department named the need itself. In a report covering 2018, DHA's psychological health center ranked the research gaps on this condition and put prevention first and long-term trajectories second. [6]

The notice is easy to pass over. DHA's first annual report on its AI work lists more than 400 projects and use cases, and few of them can be followed from the outside. [7] This one can. The partner has taken a model down this road once before and published each step, and read against that record the notice shows how a clinical model travels from a research contract to a provider's screen. On the ladder from Tuesday's issue it sits on the second rung, where the AI sorts and a person decides. [8]

Four things decide whether a tool like this helps those two soldiers: what it learns from, how it is tested, what the provider sees, and what the result can be used for. The first is the least visible. A model learns from cases where the answer is already written down, and that answer key sets the ceiling on everything built from it. For this diagnosis the department holds two.

## Nashville, then Portsmouth

In 2023 a team from Vanderbilt University Medical Center published a test of a suicide-risk model built on its own civilian patients in Nashville, run against the records of 260,583 active-duty sailors seen at Naval Medical Center Portsmouth's clinics. The question was whether a model raised in one health system would hold up in another, on a population it was never built for. It held up well enough to use. Unchanged, it scored 0.77 on the standard measure of how well a model ranks risk, a level the team called feasible for clinical deployment. Retrained on Navy records it reached 0.92, and military-specific variables added a little more. [9] The paper cautions that the retrained figures run more optimistic than the outside test. Even so, the gain points one way: a model does its best work on the population whose records it learned from.

Portsmouth was the third of four stages, and each left a paper behind. The team first built the model on past records, and it has run across Vanderbilt's hospital system since June 2019, reading the diagnostic codes, medications, visit history, and demographics already in the chart. [10] They ran it silently on live patients to see whether its predictions came true, which is what researchers mean by prospective validation. [11] They took it to the Navy. Then they ran a randomized trial of how the result reaches a clinician. [12]

The Navy stage bears most on this notice. The team drew on four Military Health System data sources covering inpatient, outpatient, purchased-care, and theater records from 2007 through 2017. [9] Its design work in military primary care, with site visits and focus groups, was funded in part through the department's Military Suicide Research Consortium and overseen by a Navy review board. [13] A civilian research team has already learned its way around military health data once.

WRAIR-West's project points straight at that record. A National Academies fellowship listing for a postdoctoral position at Lewis-McChord gives the effort a name, "Early and Accurate Prediction of Adjustment Disorder (AjD) with Scalable AI/ML," and describes it as a collaboration between WRAIR-West and Vanderbilt University Medical Center. Its three references are the Vanderbilt team's 2021 prospective validation, the 2023 Navy study, and the 2025 alert trial. The listing describes a "multi-site" project drawing on "multi-modal clinical and administrative military databases," names the model types to be tried, from penalized regression to random forests to neural networks, and sets the aim as "rapid, objective, and equitable early-screening support that reduces provider burden." [11]

That history makes sense of two phrases in the request. The algorithm is to be "trained and prospectively validated on a large, retrospective cohort" of service member records, and the contractor is to "modify the software code to run the intervention study." [2] A retrospective cohort is past data, and prospective validation looks forward. I read the plan as following Vanderbilt's stages: build on the past, test forward, then test the alert. The notice does not define the forward test or name a study site, and the solicitation is the place to say where it runs, for how long, and what providers see while it does.

The calendar gives all of it three years at most. The base year runs to March 21, 2028, and two one-year options carry the work to March 2030. [2] The method arrives with seven years of evidence behind it. What it is being pointed at is new.

## The answer key

A suicide-risk model is graded against an event that later appears in the record or does not. Adjustment disorder gives a model a softer target, because the answer is a provider's judgment recorded as a code. It is a diagnosis of exclusion, which means it cannot be given if the criteria for a closely related condition are met. It runs on a clock, with symptoms that have to begin within one month of the stressor under the international classification and within three months under the American one. [14] For about one in four service members it is later replaced by a different diagnosis. [4] The authors of one large military study were plain about the limit of the record: their data were "diagnoses entered in electronic health records," so they "cannot identify the nature of the stressor." [15]

A model trained on those codes learns how providers across the Military Health System have applied the diagnosis. For a decision aid meant to work inside that system, that is a reasonable place to start, since the provider it assists works from the same habits. It also means the model is graded against the chart, and the chart is one opinion.

The department has paid for a second. Dr. Jouhayna Bajjani-Gebara of the Uniformed Services University leads an adjustment disorder research program of roughly $4 million. It includes a $2.9 million study, funded by the Military Operational Medicine Research Program from 2023 through 2026, to validate a questionnaire built for service members called the ADNM-20-MIL. [16] Earlier work ran across more than a dozen military treatment facilities. [17] The psychometric results were published in February. Among 149 active-duty members the instrument was highly consistent internally, and its scores tracked closely with established measures of PTSD and of depression, anxiety, and stress. [14]

The team's current trial goes a step further. It collects the questionnaire and a structured PTSD interview from each participant, alongside whether the matching diagnostic code is present in the medical record. [18] That puts the two answer keys, the chart and the structured assessment, side by side in the same people. The trial is small and unfinished, with a target of 60 participants and an end date of January 2028. [18] A separate 2026 paper examined what makes providers willing to use the instrument. [19]

The notice does not mention the questionnaire or the university, and I found no public link between the two efforts. My read is that they belong together. A requirement that the model be checked against structured assessment in a sample of patients, with the agreement rate reported beside the accuracy figure, would show how much of the model's score reflects the condition and how much reflects coding.

The same reasoning applies to PTSD. WRAIR-West asks for "differential diagnostic performance relative to related conditions (e.g., posttraumatic stress disorder (PTSD))." [2] GAO has cited reports of PTSD being misdiagnosed as adjustment disorder, and department policy already requires that PTSD be addressed before certain administrative separations for a mental disorder. [20][21] A model that raised a provider's attention to PTSD in a soldier coded with adjustment disorder would be doing protective work. Reporting its confusions in both directions would show whether it does.

## The screen in the exam room

The notice leaves open what a provider will see. The partner's last design is on the record. At three Vanderbilt neurology clinics, a randomized trial compared two ways of showing the same suicide-risk score. Shown passively in the chart, the score led to screening after 12 of 307 alerts, or 4 percent. Delivered as an interruption, it led to screening after 121 of 289, or 42 percent. [12] The model was the same in both arms. The design of the screen produced a tenfold difference in what clinicians did. Neurology is a long way from a military behavioral health clinic, and whether the gap holds there is one of the things an intervention study exists to find out.

When the alert fired, clinicians screened in person, using a standard questionnaire called the C-SSRS or another assessment of their choice. [12] My read is that an adjustment disorder version would work the same way. The model reads the record before the visit, and the screen prompts the provider to ask a structured set of questions. The department has already paid for the questions.

Built from the partner's record, the visit could run like this. Before the first-term soldier sits down, the model has read the record: diagnostic codes, medications, visits, and administrative data. If the pattern crosses a threshold, the provider is interrupted once and prompted to ask the questions on a screening instrument. The answers, and the provider's judgment about them, decide what happens next. Whether the soldier is told a model was involved is one more thing for the concept documents to settle.

The contract ends in a package the notice calls a "foundational Knowledge Product": the validated algorithm together with a concept of operations and a concept of employment, refined with military stakeholders, "with a potential to scale up." [2] The fellowship listing describes interviews and focus groups as part of the work. [11] Those two concept documents settle who sees the result, at which visit, in what form, and what the provider is expected to do next.

A second lesson from the field belongs in them. When Epic's opioid-risk model was tested at three outside health systems it showed "excellent discrimination but very low sensitivity." [22] Its sensitivity was 0.078, which means it ranked patients well and caught about 8 percent of the ones it was meant to catch at the cutoff in use. The request already promises external validation and "an optimized sensitivity and specificity balance." [2] The number to ask for is sensitivity at the working threshold in a second military hospital.

There is a practical distance to cover as well. Vanderbilt's model runs inside its Epic record. MHS GENESIS runs on Oracle Health. [23] Portsmouth showed the data work can be done on military systems outside any record, and the intervention study asks more, because the code has to run where the provider is looking.

## What the flag is for

A tool like this works only as long as soldiers keep telling providers the truth. The SAFEGUARD suicide prevention initiative chose machine learning on administrative data in part because, as James Naifeh of the Uniformed Services University put it, soldiers "are less likely to report mental health symptoms and suicidal thoughts when the Army may see their responses." On the periodic health assessment 99.8 percent of soldiers denied suicidal thoughts, and 95 percent of the suicide attempts in the following six months came from that group. SAFEGUARD's controlled trials began in January, so the department is already gathering its own evidence on what a risk flag does in uniform. [24] The adjustment disorder notice draws on the same class of input, "clinical and administrative data" collected in routine care. [2] The SAFEGUARD finding concerns suicidal thoughts, so it is the nearest precedent and stops short of proof about this condition.

The worry behind those numbers has been measured. In a RAND survey of the active component published in December 2024, 58 percent of respondents said service members are often or always unsure what mental health information might be released to commanders, and the share rose to 80 percent among those with unmet mental health needs. More than half of all respondents, 56 percent, wrongly believed a missed mental health appointment triggers command notification. [25] The rules are narrower than the fear. The department's surveillance report points to the Brandon Act and DoD Instruction 6490.08, which strictly limit command notification and are meant to ease "fear of career repercussions." [3]

This diagnosis also carries administrative weight. A service member with adjustment disorder can be separated administratively for a condition that is not a disability or, if the condition lasts, evaluated through the disability system, and the two paths lead to different benefits. DoD Instruction 1332.14, which covers mental disorders that are not disabilities and does not name adjustment disorder, already requires an authorized mental health provider's finding before the administrative path opens. For members who served in imminent-danger areas it requires a diagnosis that is corroborated by a peer, endorsed by the Surgeon General, and addresses PTSD. [21] Army rules send an episode that has lasted longer than six months to the disability evaluation system. [26]

So the guardrail exists, and the concept of employment can point to it in a sentence: the output supports the treating provider's judgment and cannot by itself be the basis for a separation. A consultant psychiatrist in the United Kingdom, writing in Military Medicine in October, gave the idea a name, "therapeutic firewalling," and proposed it as one of four conditions for using AI in military mental health care. [27] The principle is older than the technology. In 2015 Michael Schoenbaum, a senior advisor at the National Institute of Mental Health and a scientific principal for the Army's STARRS study, said that if predicted risk "is used in punitive ways instead of to help people, then what you'll probably do is drive the problem underground." [28]

## What this one previews

The knowledge product closes, in the notice's words, with "recommendations for future operational integration and scalability." [2] No follow-on program, sponsor, or fielding plan is named, so the contract sets up a possible later buy and promises nothing past itself. If the model validates, the distance to the next condition looks short. The same records, the same staged testing, and the same concept documents would serve a model for any diagnosis a provider has to make from a chart under time pressure.

It would also arrive ahead of the market. The closest commercial product I found, a British intake tool called Limbic Access, is a Class IIa medical device used in about 40 percent of NHS Talking Therapies services. Its maker says it predicts diagnoses across a range of conditions that includes PTSD. Adjustment disorder does not appear on its published list. [29] In the United States no AI-enabled device on FDA's list is authorized for a primary psychiatric use, according to a 2026 federal publication. [30] A decision aid the department builds and uses for itself may never pass through FDA review. A version a vendor later sold would be a different matter, and the notice is silent on both.

The inputs are growing while the work proceeds. DHA's ambient listening tool has drafted more than 700,000 clinic notes. [7] I expect notes like those to join what the notice calls "behavioral health data that is already collected as part of standard care practice." [2] A model that reads what was said in the room would know more than one that reads codes, which raises the value of settling the rules for the flag before the inputs get richer.

The rules have a date. DHA's AI strategy is due March 31, nine days after this base year would begin. Tuesday's issue found that the campaign plan assigns no task for model monitoring, bias testing, or telling a patient that AI is in use, so the strategy has to supply them. [8] A model headed for an intervention study will need those answers early.

For anyone writing or reading the solicitation that follows, the base year has five things to show. The forward test has a site and a duration. The model's agreement with structured assessment is reported beside its accuracy against the chart, and its confusions with PTSD are reported in both directions. Sensitivity holds at the working threshold in a second military hospital, with scores reported before and after retraining on local records. The concept of employment says in plain words what the result is for. Each has a precedent in the public record, and none of them needs a new invention.

One caution belongs with them. In the study of 10,720 service members, more than four in ten carried no diagnosis at follow-up. [4] For a condition that often clears, the useful response to an early flag is a second look and a follow-up visit, which is what a decision aid on the second rung is built to prompt.

Somewhere this week a soldier in a first enlistment is telling a provider that things at home are bad. The provider has a full schedule and will enter a code before the next patient. Codes like that one are what the model will learn from, and the department has already paid for a way to check them.

The next soldier in that chair gets what it learned.

Let's roll.

— Mary

Mission Meets Tech

---

*The views expressed in this newsletter are my own and do not represent the official position of any organization. This content is for informational purposes only.*

---

## MMT Premium

This issue follows one research notice from a contracting office toward the exam room. This week's Capture Corner reads the same notice as a buy: its terms item by item, the response rules for December 17, the partner's federal award history, the two acquisition structures that fit the text, the contractor tasks still open, and the calendar through March 2030.

**Founding Member rate: $199/year**, locked permanently for the first 100 subscribers.

**Standard rate:** $249/year or $29/month.

Premium adds 48-hour early access to deep-dive analysis, monthly Capture Intelligence Sheets with sourced action windows, direct Q&A access (reply to any premium issue), and tool discounts: ProposalPulse $14.99 per assessment, MarketPulse $35 per brief.

**Subscribe at missionmeetstech.com/pricing.**

---

## Sources

[1] Mash and colleagues, Military Medicine, June 23, 2026, a STARRS-LS study, via PubMed Central. Source for: Regular Army enlisted soldiers, 2015 through 2019; adjustment disorder as the first documented mental disorder in service for 63.7 percent of cases; risk highest in years 1 through 4 and again in years 17 through 20; a stressor or marital-problem code in the past month as the strongest predictor, with an odds ratio of 5.7 early in a career; and a relative risk of suicide "nearly five times higher" for soldiers with the diagnosis, citing Bachynski and colleagues on Army suicides in 2007 and 2008. The two soldiers described are the author's shorthand for those two risk peaks. https://pmc.ncbi.nlm.nih.gov/articles/PMC13353912/

[2] Defense Health Agency, Medical Research and Development Contracting Division 1, sources sought notice PANDHA-27-P-0000_051954, "Artificial Intelligence Machine Learning Tool," posted December 3, 2026, updated December 4, 2026, and its request for information attachment, SAM.gov. Source for: the subject line naming Vanderbilt; WRAIR-West as the requiring activity; the response deadline of 10:00 a.m. Eastern on December 17, 2026, and the five-page limit; the base period of March 22, 2027, to March 21, 2028, with two one-year options through March 21, 2030; no published dollar value; training and prospective validation "on a large, retrospective cohort" of active-duty records using routinely collected "clinical and administrative data" and "behavioral health data that is already collected as part of standard care practice"; "differential diagnostic performance relative to related conditions (e.g., posttraumatic stress disorder (PTSD))"; the statement that adjustment disorder is "the most frequently diagnosed mental health condition among Active-Duty Service Members"; "diagnostic decision complexity" and "high provider burden"; internal and external validation; "an optimized sensitivity and specificity balance"; the absence of a named study site; the "foundational Knowledge Product" with a concept of operations and concept of employment "with a potential to scale up"; the task to "modify the software code to run the intervention study"; and "recommendations for future operational integration and scalability." SAM.gov labels the notice "Sources Sought (Updated)"; the attachment calls itself "strictly a Request for Information." The reading of the validation plan as staged is the author's. https://sam.gov/opp/60109f598eb14cd18cb79d4fa6423ba5/view and https://sam.gov/api/prod/opps/v3/opportunities/resources/files/29fa7b42615b460db92a75ce1fc24275/download

[3] Defense Health Agency, Medical Surveillance Monthly Report, annual mental health report, August 1, 2026. Source for: adjustment disorder as 27.3 percent of incident mental health diagnoses among active-duty members from 2021 through 2025, ahead of anxiety at 21.5 percent and PTSD at 9.7 percent; and the report's reference to the Brandon Act and DoD Instruction 6490.08 as limits on command notification meant to mitigate "fear of career repercussions." The ranking is for new diagnoses. https://www.health.mil/News/Articles/2026/08/01/MSMR-Mental-Health-2025

[4] Morgan and colleagues, Journal of Affective Disorders, 2023. Source for: 10,720 service members with an incident adjustment disorder diagnosis, of whom 24.3 percent moved to another psychiatric diagnosis, 8.9 percent had chronic adjustment disorder, and 43.7 percent had no diagnosis at follow-up, as stated in the abstract; and deployment as the strongest predictor of moving to another diagnosis. https://pubmed.ncbi.nlm.nih.gov/36455712/

[5] DefenseScoop, Jon Harper, "Walter Reed Army Institute of Research seeks to develop AI tool to screen for adjustment disorders among troops," December 7, 2026. Source for: news reporting on the notice. https://defensescoop.com/2026/12/07/adjustment-disorder-military-service-members-ai/

[6] Defense Health Agency, Psychological Health Center of Excellence, research gaps report for adjustment disorders, calendar year 2018, released March 2019. Source for: prevention interventions ranked first and longitudinal trajectories second among research gaps. https://health.mil/Reference-Center/Publications/2021/04/29/PHCoE-Research-Gaps-Report-for-Adjustment-Disorders_2018_508

[7] Defense Health Agency, "FY26 Super Intelligence Annual Report," 2026, and DHA, announcement of the report, December 4, 2026. Source for: more than 400 projects and use cases, as stated in the report, and ambient listening having produced more than 700,000 notes. The report's own term is "super intelligence (SI)." The reading that ambient notes will become model inputs is the author's. https://dha.mil/Reference-Library/d/o/w/DOW-SI-Annual-Report-FY-2026 and https://dha.mil/News/2026/12/04/15/58/DHA-first-Super-Intelligence-Annual-Report-highlights-progress

[8] Mission Meets Tech, "The Next Rung," December 8, 2026. Source for: the sorting of AI in military and veterans health onto four rungs by who makes the decision, with the second rung defined as the AI sorting while a person decides; the DHA AI Strategy due March 31, 2027; and the finding that the campaign plan assigns no task for model monitoring, bias testing, or telling a patient that AI is in use. https://missionmeetstech.com/newsletter/the-next-rung/

[9] JAMA Network Open, external validation of the Vanderbilt suicide-risk model in Navy primary care, 2023, via PubMed Central, and VUMC News, report on the study, November 17, 2023. Source for: a civilian suicide-risk model tested on 260,583 active-duty Navy service members seen at Naval Medical Center Portsmouth clinics, in a study covering 2007 through 2017; use of Military Health System inpatient, outpatient, purchased-care, and theater data (SIDR, CAPER, TED-NI, and the Theater Medical Data Store); an AUROC of 0.77 for the unchanged civilian model, which VUMC called "feasible accuracy for clinical deployment"; 0.92 after retraining on Navy data; an AUROC unchanged at 0.92 and an AUPRC rising from 0.62 to 0.66 when military-specific variables were added; and the paper's caution that the retrained figures carry more optimism than the external test. https://pmc.ncbi.nlm.nih.gov/articles/PMC10632956/ and https://news.vumc.org/2023/11/17/study-validates-use-of-vumc-suicide-risk-model-in-navy-primary-care/

[10] JAMA Network Open, study of the Vanderbilt suicide-risk model, 2022. Source for: the model running across Vanderbilt University Medical Center since June 2019 inside its Epic record, on diagnostic codes, medications, utilization, and demographics. https://jamanetwork.com/journals/jamanetworkopen/fullarticle/10.1001/jamanetworkopen.2022.12095

[11] National Academies of Sciences, Engineering, and Medicine, NRC Research Associateship Programs, opportunity 97.15.01.C1162, "Postdoctoral Fellow - WRAIR-West - Diagnostic and Decision Support for Adjustment Disorder." Source for: the project title "Early and Accurate Prediction of Adjustment Disorder (AjD) with Scalable AI/ML"; its description as a collaboration between WRAIR-West and Vanderbilt University Medical Center; "multi-site" and "multi-modal clinical and administrative military databases"; penalized regression, random forests, and neural networks; the aim of "rapid, objective, and equitable early-screening support that reduces provider burden"; interviews and focus groups; and three references to the Vanderbilt team's 2021, 2023, and 2025 papers. The 2021 reference, Walsh and colleagues, JAMA Network Open 4(3):e211428, is the source here for the prospective validation stage. https://ofell.nas.edu/RAPLab10/opportunity/opportunity.aspx?LabCode=97&ROPCD=971501&RONum=C1162

[12] Walsh and colleagues, "Risk Model-Guided Clinical Decision Support for Suicide Screening: A Randomized Clinical Trial," JAMA Network Open 8(1):e2452371, January 3, 2025, via PubMed Central, and VUMC News, report on the trial, January 3, 2025. Source for: three neurology clinics; screening after 121 of 289 interruptive alerts (42 percent) and 12 of 307 passive ones (4 percent); and in-person screening with the C-SSRS or another assessment of the clinician's choice after an alert. The observation about neurology and military behavioral health is the author's. https://pmc.ncbi.nlm.nih.gov/articles/PMC11699529/ and https://news.vumc.org/2025/01/03/ai-tested-for-alerting-clinicians-of-suicide-risk-at-three-vumc-clinics/

[13] PubMed Central, design study for suicide-risk decision support in military primary care. Source for: design work with site visits and focus groups in military primary care, supported in part by the Military Suicide Research Consortium (award W81XWH-10-2-0181), under a Naval Medical Center Portsmouth institutional review board. This is the design study, not the 2023 validation study. https://pmc.ncbi.nlm.nih.gov/articles/PMC8075431/

[14] Bajjani-Gebara and colleagues, "Evaluating a Tool for Assessment of Adjustment Disorder in the U.S. Military: The Adjustment Disorder-New Module 20 for Military (ADNM-20-MIL)," International Journal of Methods in Psychiatric Research 35(1):e70063, published February 9, 2026, via PubMed Central. Source for: adjustment disorder as a diagnosis that cannot be given when criteria for closely related disorders are met; onset limits of one month under ICD-11 and three months under DSM-5-TR; and the psychometric evaluation among 149 active-duty members, with Cronbach's alpha of 0.96 and convergence of 0.81 with the PCL-5 and 0.83 with the DASS-21. https://pmc.ncbi.nlm.nih.gov/articles/PMC12884126/

[15] Morgan and colleagues, Military Medicine 188(7-8):e1501, 2023. Source for: the authors' statement that their data are "diagnoses entered in electronic health records," so they "cannot identify the nature of the stressor." https://academic.oup.com/milmed/article/188/7-8/e1501/6511430

[16] Uniformed Services University, faculty profile of Dr. Jouhayna Bajjani-Gebara. Source for: an Adjustment Disorders Research Program of about $4 million, and a $2.9 million Military Operational Medicine Research Program study, 2023 through 2026, "Disease Trajectories and ADNM-20-Mil Validation." https://www.usuhs.edu/profile/jouhayna-bajjani-gebara-phd-mhsc-msn-bsn

[17] Uniformed Services University, Graduate School of Nursing, adjustment disorder study page. Source for: earlier work across more than a dozen military treatment facilities. https://nursing.usuhs.edu/adj-study

[18] ClinicalTrials.gov, NCT06885554, "Adjustment Disorders in the US Military: Disease Trajectories and ADNM-20-Mil Validation." Source for: collection of the ADNM-20-MIL and the CAPS-5 structured PTSD interview alongside the presence or absence of the affiliated ICD-10 or DSM-5 diagnostic code in the medical record. The trial is recruiting, targets 60 participants, and is listed through January 2028. The description of this as a comparison of two answer keys is the author's. https://www.clinicaltrials.gov/study/NCT06885554

[19] Military Medicine, advance article on provider intent to use the ADNM-20-MIL, 2026. Source for: a study of 60 providers on what drives intent to use the instrument. https://academic.oup.com/milmed/advance-article-abstract/doi/10.1093/milmed/usag422/8788380

[20] Government Accountability Office, GAO-17-260, report on PTSD, TBI, and misconduct separations, May 2017. Source for: GAO including adjustment disorder in its review "as there have been reports of PTSD or TBI being misdiagnosed as these conditions." https://www.gao.gov/assets/690/685052.pdf

[21] Department of Defense Instruction 1332.14, "Enlisted Administrative Separations." Source for: separation for a mental disorder not constituting a physical disability being "not authorized unless" an authorized mental health provider finds the member's ability to function effectively significantly impaired; and, for members who served in imminent-danger pay areas, a diagnosis that is peer-corroborated, endorsed by the Surgeon General, and must "address post-traumatic stress disorder (PTSD) and other mental illness co-morbidity." The instruction covers mental disorders that are not disabilities and does not name adjustment disorder. https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodi/133214p.pdf

[22] Journal of General Internal Medicine, external validation of Epic's opioid-risk model across three health systems, 2026, via PubMed. Source for: "excellent discrimination but very low sensitivity," and sensitivity of 0.078. https://pubmed.ncbi.nlm.nih.gov/41703383/

[23] medRxiv, trial protocol for the Vanderbilt suicide-risk decision support, 2024, and Defense Health Agency, notice of intent regarding Oracle Health, SAM.gov. Source for: the Vanderbilt model running in VUMC's Epic system, called eStar, and Oracle Health as the core MHS GENESIS platform. The notice names neither record system; the comparison is the author's. https://www.medrxiv.org/content/medrxiv/early/2024/03/18/2024.03.14.24304318/DC3/embed/media-3.docx?download=true and https://sam.gov/opp/8eab9996b3eb4632ace81014f963c351/view

[24] Health.mil, DVIDS article on the SAFEGUARD suicide prevention initiative, August 2026. Source for: SAFEGUARD's use of machine learning on administrative data in part because, in the words of James Naifeh of the Uniformed Services University, soldiers "are less likely to report mental health symptoms and suicidal thoughts when the Army may see their responses"; 99.8 percent of soldiers denying suicidal thoughts on the periodic health assessment; 95 percent of suicide attempts in the following six months occurring among those who denied them; and controlled trials beginning in January 2026. The finding concerns suicidal ideation, not adjustment disorder. https://health.mil/News/Dvids-Articles/2026/08/31/news573441

[25] RAND Corporation, research report RRA2681-1, December 17, 2024. Source for: 58 percent of active-component respondents, and 80 percent of those with unmet mental health needs, saying service members are often or always unsure what information might be released to commanders; and 56 percent wrongly believing a missed mental health appointment triggers command notification. https://www.rand.org/pubs/research_reports/RRA2681-1.html

[26] Army Regulation 635-200, as excerpted by the GI Rights Hotline, and Army Board for Correction of Military Records, record AR20240007900, quoting the regulation. Source for: an adjustment disorder episode having to be under six months when separation starts, and referral to the Integrated Disability Evaluation System when it has lasted longer and still interferes with duty. https://girightshotline.org/en/military-knowledge-base/other-designated-physical-and-mental-conditions-discharge/army/ and https://boards.law.af.mil/ARMY/BCMR/CY2024/AR20240007900_Redacted.pdf

[27] Tahseen, commentary in Military Medicine, October 28, 2026. Source for: "therapeutic firewalling," the second of four conditions the author proposes for using AI in military mental health care. The author is a consultant psychiatrist in the United Kingdom writing about U.S. policy. https://academic.oup.com/milmed/advance-article-abstract/doi/10.1093/milmed/usag488/9004110

[28] Government Executive, "Unlocking Soldier Suicide," and its September 8, 2015 version. Source for: Michael Schoenbaum, identified as a scientific principal for the STARRS study and a senior advisor at the National Institute of Mental Health, saying that if predicted risk "is used in punitive ways instead of to help people, then what you'll probably do is drive the problem underground." https://www.govexec.com/feature/unlocking-soldier-suicide/ and https://www.govexec.com/defense/2015/09/how-army-unlocking-soldier-suicide/120455/

[29] National Institute for Health and Care Excellence, guidance HTG756, information about the technologies, and Limbic, product page for Limbic Access. Source for: Limbic Access as a UKCA Class IIa medical device used for referral and triage in NHS Talking Therapies, in about 40 percent of services; and the maker's statement that it predicts diagnoses "across a range of conditions, including depression, generalized anxiety disorder, PTSD, health anxiety, social anxiety, OCD, panic disorder, eating disorders, and more." NICE states that diagnosis was outside the scope of its assessment. The maker's list ends "and more," so the absence of adjustment disorder is an observation about the published list. https://www.nice.org.uk/guidance/HTG756/chapter/2-information-about-the-technologies and https://www.limbic.ai/access

[30] Substance Abuse and Mental Health Services Administration, publication on AI in mental health services, PEP26-01-003, 2026. Source for: no AI-enabled device on FDA's list being authorized for a primary psychiatric use. https://library.samhsa.gov/sites/default/files/ai-mental-health-services-pep26-01-003.pdf

Sources verified as of December 10, 2026.
