# Set up GitHub Spec Kit in your environment

## Install the uv tool

You can install the uv tool using one of the following methods:

```
curl -LsSf https://astral.sh/uv/install.sh | sh
```

## Install Specify CLI

The recommended approach is to install specify-cli globally using uv. A global installation makes the specify command available in any project.

```
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git
```

## Verifying your installation

After installing, verify that GitHub Spec Kit is working correctly:

```
specify check
```

## Command overview

GitHub Spec Kit provides two types of commands:

- Terminal commands: Run in your shell (like specify init, specify check)
- Slash commands: Run inside your AI assistant's chat interface (like /speckit.specify, /speckit.plan)

The workflow follows a specific sequence, with each command building on the outputs of the previous one:

| Order | Command                | Type     | Output            |
|-------|------------------------|----------|-------------------|
| 1     | `specify init`         | Terminal | Project structure |
| 2     | `/speckit.constitution`| Slash    | constitution.md   |
| 3     | `/speckit.specify`     | Slash    | spec.md           |
| 4     | `/speckit.plan`        | Slash    | plan.md           |
| 5     | `/speckit.tasks`       | Slash    | tasks.md          |
| 6     | `/speckit.implement`   | Slash    | Source code       |


## Project initialization

Initialize your project with the specify init terminal command. This command sets up the necessary directory structure, configuration files, and templates for GitHub Spec Kit to work.

### The specify init command

Start every GitHub Spec Kit project with the specify init command in your terminal:
```
specify init my-project
# specify init .
# specify init --here
```

## Creating the constitution

The constitution defines your project's guiding principles, constraints, and non-negotiable requirements. It ensures consistency across specifications, plans, and code.

### The /speckit.constitution command

Before diving into features, establish your project's guiding principles. In your AI assistant's chat, type:

```
/speckit.constitution
```

### What constitution.md contains

A typical constitution includes:

- Technology standards: Required languages, frameworks, and services
- Security requirements: Authentication, authorization, and data protection rules
- Performance expectations: Response time targets, scalability requirements
- Coding conventions: Naming patterns, architectural patterns, testing requirements
- Compliance needs: Regulatory or organizational policy requirements

## Writing specifications

The specification defines what you're building - user stories, acceptance criteria, and requirements.

### The /speckit.specify command

With the constitution in place, create your first feature specification. In the AI chat, provide a description of what you want to build:

```
/speckit.specify Create a user registration feature that allows users to sign up with email and password, including validation and error handling.
```
The AI generates a spec.md file based on your description.

### What spec.md contains

The generated specification includes the standard sections you learned about in Unit 5: summary, user stories, acceptance criteria, functional requirements, nonfunctional requirements, and edge cases.

User stories describe features from the user's perspective. For example, a user story could be similar to the following example:

```As a new user, I want to create an account using my email and password so that I can access personalized features on the platform.```

Acceptance criteria define the conditions that must be met for the feature to be considered complete. For example, acceptance criteria for the user registration feature could include:
- The registration form must include fields for email and password.
- The email field must validate that the input is in a valid email format.
- The password field must require a minimum of 8 characters and include at least one uppercase letter and one number.
- Upon successful registration, the user should receive a confirmation email.
- If the email is already in use, the user should receive an error message indicating that the email is already registered.


### Iterate on your specification

The generated spec is a starting point. You can edit the spec.md file to refine user stories, add more acceptance criteria, or include additional requirements. The AI will use the updated spec for subsequent commands like planning and task generation.

1. Verify completeness: Ensure all necessary user stories and acceptance criteria are included.
2. Check Accuracy: Make sure the spec accurately reflects your vision for the feature.
3. Add missing details: If there are any gaps or missing information, fill those in to provide a complete picture for the planning and implementation stages.
4. Remove irrelevant information: If the AI included any information that is not relevant to your project, remove it to keep the specification focused and clear.

## Creating the technical plan

The technical plan outlines how you implement the specification - architecture, technology choices, and implementation sequence.

### The /speckit.plan command

With a complete specification, create the technical design. Provide guidance about your preferred technologies and constraints:

```/speckit.plan Use a microservices architecture with Node.js for the backend and React for the frontend. The registration service should be implemented as a separate microservice that communicates with the main application via REST APIs. Use SQLLite for data storage and implement JWT for authentication.```

The AI generates a plan.md file that details the technical approach to implementing the specification.

### What plan.md contains

The generated plan includes the sections covered: architecture overview, technology stack, implementation sequence, constitution verification, and assumptions. The AI translates your specification requirements into technical decisions. For example:

- Build a registration service should be implemented as a separate microservice that communicates with the main application via REST APIs. Use SQLLite for data storage and implement JWT for authentication.

### Iterate on your technical plan

Check that the plan makes sense and aligns with your expectations:

- Are the technology choices appropriate?
- Does the architecture address all specification requirements?
- Is anything from the spec unaddressed in the plan?

If the AI proposed something you don't want (maybe it chose a database you don't prefer), edit the plan. The plan drives task generation, so it needs to be correct before proceeding.


## Generating tasks list

The task list breaks down the plan into discrete, actionable work items for implementation.

### The /speckit.tasks command

With a solid technical plan, generate the task list. In the AI chat, type:

```
/speckit.tasks
```

### What tasks.md contains

The generated tasks.md file includes a list of tasks derived from the technical plan. Each task is a specific action item that contributes to implementing the feature as outlined in the specification and plan. For example, tasks for the user registration feature might include:

- Set up the registration microservice project structure
- Implement the registration API endpoint
- Create the registration form in the frontend
- Implement email validation logic
- Implement password validation logic
- Set up the database schema for user accounts
- Implement JWT authentication for the registration service

### Iterate on your task list

Cross-check the task list against the spec and plan:

- Do these tasks, if completed, fulfill everything in the spec?
- Is any requirement missing a corresponding task?
- Are any tasks too vague or too large to implement directly?

If a task says something like "Implement authentication," that's probably too broad - break it down into smaller, specific tasks.


## Implementing the tasks

The implementation process uses the task list to generate working code, either with AI assistance or manually.

### The /speckit.implement command

GitHub Spec Kit provides an implement command that guides AI-assisted code generation:

```
/ speckit.implement
```

The AI works through tasks sequentially, generating code for each one. You can also target specific tasks:

```
/ speckit.implement implement tasks 1-3
```

### Implementation approaches

You have options for how to work through tasks:

- AI-assisted implementation: Use /speckit.implement to have the AI generate code for each task. Review and validate each piece before moving on.

- Manual implementation with AI help: Work through tasks yourself, using your AI assistant for code suggestions and completion as needed.

- Hybrid approach: Use AI for some tasks (especially boilerplate or repetitive work) and write others manually.

### Verify each implementation step

However you implement, verify each task against the specification:

- Does the code do what the spec requires?
- Does it follow the plan's architectural decisions?
- Does it align with constitution principles?

Run tests, manually check behavior, or use whatever verification is appropriate for the task.


## Optional enhancement commands

### The /speckit.clarify command

If any part of the specification, plan, or tasks is unclear, use this command to ask the AI for clarification. For example:

```
/speckit.clarify Why does task 3 require JWT authentication? Can you explain the reasoning behind that choice?
```

### The /speckit.analyze command

Performs cross-artifact consistency checking. It verifies that:

- The plan addresses all specification requirements
- Tasks cover all plan elements
- Everything aligns with the constitution

Run this command after generating plan and tasks but before implementing.

```
/speckit.analyze
```

### The /speckit.checklist command

Generates quality verification checklists for your specification. Use this command for self-review before sharing specs with stakeholders.

```
/speckit.checklist
```

## Best practices for using GitHub Spec Kit

There are several best practices to follow when using GitHub Spec Kit:

- **Always review AI outputs:** Don't blindly accept generated content. The AI assists, but you're the domain expert.
- **Communicate clearly in prompts:** The quality of output depends on the quality of input. Include all important requirements and constraints.
- **Use the constitution for consistency:** Document organizational standards early so all generated artifacts follow them.
- **Commit your artifacts:** Save spec.md, plan.md, and tasks.md in your repository alongside code. They're valuable documentation.
- **Know when to re-run vs. edit:** If output is wrong, consider rerunning with a better prompt. For minor issues, just edit the file directly.
- **Follow the sequence:** Run commands in order - spec before plan, plan before tasks. Each builds on the previous outputs.