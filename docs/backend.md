
**SYSTEM INSTRUCTION FOR CURSOR:**
You are an expert full-stack architect and founding-engineer–level backend developer.
Your task is to generate a complete backend system called **VoyageCore**, an AI-agentic trip-planner backend built with **Node.js + TypeScript + Express + MongoDB + Redis + BullMQ**.

Build the system as if it will be used in a production startup: modular, scalable, maintainable, and clean.

---

## **1. PROJECT GOAL**

Create a **backend-heavy, production-quality, system-designed AI Trip Planner**, including:

* REST APIs for trips, preferences, users, budgets
* AI agent workflows (multi-step agent pipeline)
* Integration with public APIs (weather, flights, hotels, places)
* Redis caching
* Queue-based background workers (BullMQ)
* MongoDB models
* Error handling & logging
* Config-driven architecture
* Clear folder structure
* Swagger API documentation
* Clean, typed responses

---

## **2. HIGH-LEVEL FEATURES (IMPLEMENT ALL)**

### **A. Trip Planning Engine (core module)**

* Multi-day itinerary generator
* Budget-aware planning
* Preference-based planning (food, nature, nightlife, etc.)
* LLM-based optimization
* Step-by-step agent pipeline

### **B. Agent Pipeline (critical)**

Implement a workflow engine with these agents:

1. **Destination Analyzer Agent** → weather, season, popularity
2. **Flight + Hotel Price Agent** → uses sample/mock APIs (create service functions)
3. **Itinerary Generator Agent** → generates day-wise plan
4. **Constraint Validator Agent** → checks time, budget, preferences
5. **Optimizer Agent** → final refinements, reduces travel time

Each agent returns structured JSON, not raw text.

---

## **3. BACKEND MODULES TO GENERATE**

### **Core folders:**

```
src/
  config/
  routes/
  controllers/
  services/
  agents/
  workers/
  queues/
  utils/
  db/
  middleware/
  models/
  types/
```

### **Modules to implement fully:**

#### **(1) Trip Module**

* POST /trip/create
* GET /trip/:id
* POST /trip/optimize
* POST /trip/budget
* POST /trip/preferences
* Services: TripService
* Model: Trip, DayPlan, Activity
* Include validation

#### **(2) User Module**

* POST /user/register
* POST /user/login
* GET /user/:id/preferences

#### **(3) External API Integrations**

Create clean service wrappers:

* WeatherService
* FlightService
* HotelService
* PlacesService
  (Use sample APIs or mock and document them.)

#### **(4) AI & Agent Module**

* AgentRunner
* Five agent classes
* Type-safe inputs + outputs
* Logs for every step
* Retry logic
* Timeouts

#### **(5) Queue + Worker System**

Using **BullMQ + Redis**:

* Queue for trip planning
* Worker that runs the agent pipeline
* Status tracking
* Store logs in Mongo

#### **(6) Caching Layer**

Redis caching:

* Weather
* Places
* Currency
* Top attractions

#### **(7) Database Models (MongoDB)**

Create models for:

* User
* Trip
* Preference
* PricingSnapshot
* AgentRunLog

Use Mongoose + TypeScript.

---

## **4. ARCHITECTURAL REQUIREMENTS**

Implement:

* Clean architecture (controllers → services → repositories → agents/workers)
* Centralized error handler
* Centralized logging system
* Config system using environment variables
* Strong TypeScript typing everywhere
* Consistent response format
* Swagger/OpenAPI docs
* Include a final system architecture diagram in markdown

---

## **5. WHAT TO GENERATE FIRST**

Start with:

1. **Project folder structure**
2. **Package.json**
3. **tsconfig.json**
4. **src/server.ts**
5. **Complete folder scaffolding**
6. **Config loader + env**
7. **Database connection**
8. **Redis connection**
9. **Trip model + Trip routes**
10. A blueprint markdown file: `ARCHITECTURE.md`

    * System diagram
    * API list
    * Agent pipeline flow
    * Data flow diagram

After that, proceed module-by-module.

---

## **6. CODING STYLE**

* TypeScript strict
* No `any`
* Use async/await everywhere
* Modular functions
* Write clean comments
* Use DTOs for request/response
* No giant files
* Avoid hardcoding
* Use interfaces for agent inputs/outputs

---

## **7. FINAL OUTPUT REQUIREMENT**

Generate everything as real production code:

* Multiple files
* Real functions (not placeholders)
* Strong typing
* Full agent implementations
* Realistic dummy API integrations
* Working queue + worker logic

---

**Start now by generating the project structure + base files. After that, continue with modules in order.**



