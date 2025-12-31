<h1 align="center">TechStyle Co. Customer Support AI 🛍️🤖</h1>

<p>
TechStyle Co. Customer Support AI is an intelligent e-commerce chatbot that provides instant customer service for online shoppers. 
It offers real-time assistance with shipping policies, returns/refunds, product inquiries, and general support questions. 
All conversations are saved with full context, allowing customers to continue previous discussions seamlessly.
</p>

## 🖥️ Tech Stack

**Frontend:**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)&nbsp;
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)&nbsp;
![ShadCN](https://img.shields.io/badge/ShadCN-000000?style=for-the-badge&logo=radixui&logoColor=white)&nbsp;

**Backend:**

![tRPC](https://img.shields.io/badge/tRPC-2596BE?style=for-the-badge&logo=trpc&logoColor=white)&nbsp;
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?style=for-the-badge&logo=postgresql&logoColor=white)&nbsp;
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)&nbsp;

**AI Integration:**

![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)&nbsp;

---

## 📌 Key Features

<dl>
<dt>🛒 E-Commerce Support AI:</dt>
<dd>Intelligent chatbot trained on store policies including shipping, returns, refunds, exchanges, and product information.</dd>

<dt>🔒 Robust Input Validation:</dt>
<dd>
  <ul>
    <li>Empty message rejection with user-friendly warnings</li>
    <li>Message length limits (max 4000 characters) with visual indicators</li>
    <li>Character counter appears when approaching limit</li>
    <li>Input sanitization to prevent injection attacks</li>
  </ul>
</dd>

<dt>⚡ Comprehensive Error Handling:</dt>
<dd>
  <ul>
    <li>API timeout handling with graceful fallback</li>
    <li>Rate limit detection with helpful user messages</li>
    <li>Invalid API key detection without exposing sensitive data</li>
    <li>Network error recovery with retry logic</li>
    <li>All errors surfaced as clean, user-friendly messages in UI</li>
  </ul>
</dd>

<dt>🛡️ Security & Best Practices:</dt>
<dd>
  <ul>
    <li>No hardcoded secrets - all sensitive data in environment variables</li>
    <li>API key validation at server startup</li>
    <li>Input sanitization removes control characters and normalizes Unicode</li>
    <li>Proper error messages that don't leak system details</li>
  </ul>
</dd>

<dt>📦 Store Knowledge Base:</dt>
<dd>AI is pre-trained with comprehensive store information including shipping policies (domestic & international), returns & refunds policy (30-day window), exchange procedures, payment methods, and product categories.</dd>

<dt>💬 Context-Aware Conversations:</dt>
<dd>Maintains conversation flow across multiple turns with smart session management and message history.</dd>

<dt>📂 Message Persistence:</dt>
<dd>All conversations stored securely in PostgreSQL with proper indexing and timestamps.</dd>

<dt>🕒 Chat History & Session Management:</dt>
<dd>Users can view past conversations, create new sessions, and continue previous discussions seamlessly.</dd>

<dt>📱 Responsive Design:</dt>
<dd>Mobile-first UI with collapsible sidebar, optimized for all screen sizes.</dd>

</dl>

## 🔧 Input Validation & Error Handling

### Message Validation
- **Minimum Length:** 1 character (prevents empty submissions)
- **Maximum Length:** 4,000 characters
- **Warning Threshold:** Visual warning at 3,000 characters
- **Real-time Feedback:** Character counter and color-coded warnings

### Backend Safeguards
```typescript
✅ Input sanitization (removes control characters, normalizes Unicode)
✅ Zod schema validation with descriptive error messages
✅ Try-catch blocks on all async operations
✅ Graceful degradation on API failures
✅ Database error handling with user-friendly messages
```

### Error Scenarios Handled
- ⏱️ API timeouts (30s limit with configurable retries)
- 🔑 Invalid/missing API keys
- 📊 Rate limiting (429 errors)
- 🌐 Network connectivity issues
- 🔧 Service unavailability (503 errors)
- ❌ Malformed requests (400 errors)
- 💾 Database connection failures

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- PostgreSQL database
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database (Required)
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"

# OpenAI API Key (Required)
OPENAI_API_KEY="sk-your-api-key-here"

# Application URL (Optional)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

⚠️ **Important:** Never commit your `.env` file to version control!

## 🏠 Running the Project Locally

1.  **Clone the Repository:**

    ```sh
    git clone https://github.com/Zivanika/Customer-Support-Ai.git
    cd Customer-Support-Ai
    ```

2.  **Install Dependencies:**

    ```sh
    npm install
    # or
    pnpm install
    ```

3.  **Set Up Database:**

    ```sh
    # Generate Prisma client
    npx prisma generate
    
    # Run database migrations
    npx prisma migrate dev
    
    # (Optional) Seed database
    npx prisma db seed
    ```

4.  **Run the Development Server:**

    ```sh
    npm run dev
    # or
    pnpm dev
    ```

5.  **Open Your Browser:**

    Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 Store Configuration

The AI is pre-configured with knowledge about **TechStyle Co.**, a fictional e-commerce store. You can customize the store details in `src/lib/constants.ts`:

```typescript
export const STORE_CONFIG = {
  name: "Your Store Name",
  domain: "www.yourstore.com",
  email: "support@yourstore.com",
  phone: "+1 (555) 123-4567",
};

export const STORE_KNOWLEDGE = {
  shipping: { /* customize shipping policies */ },
  returns: { /* customize return policies */ },
  // ... more configurations
};
```

## 🧪 Testing Error Scenarios

Try these test cases to see error handling in action:

1. **Empty Message:** Try sending a blank message
2. **Long Message:** Type a message over 4,000 characters
3. **API Issues:** Temporarily use invalid API key to see error handling
4. **Network Issues:** Disconnect internet to see network error messages

## 📊 Architecture

```
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── ChatLayout.tsx      # Main layout with auth & session management
│   │   │   ├── ChatInput.tsx       # Input with validation & character count
│   │   │   ├── ChatMessages.tsx    # Message display component
│   │   │   └── Sidebar.tsx         # Session history sidebar
│   │   └── page.tsx
│   ├── hooks/
│   │   ├── use-chat.ts             # Chat logic with validation
│   │   └── use-chat-sessions.ts
│   ├── server/
│   │   └── routers/
│   │       └── chat.ts             # tRPC router with error handling
│   └── lib/
│       └── constants.ts            # Store knowledge & config
```

## 🔐 Security Features

- ✅ No hardcoded API keys or secrets
- ✅ Environment variable validation at startup
- ✅ Input sanitization on all user messages
- ✅ SQL injection prevention via Prisma ORM
- ✅ Rate limiting ready (configurable)
- ✅ Error messages don't expose system internals

## 📜 License

This project is licensed under the MIT License.



[![forthebadge](https://forthebadge.com/images/badges/built-with-love.svg)](https://forthebadge.com)
