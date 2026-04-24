# نظام المصادقة الآمن - ShopHub

## نظرة عامة

تم تطبيق نظام مصادقة آمن يدعم:
- ✅ المصادقة بالبريد الإلكتروني وكلمة المرور
- ✅ تشفير كلمات المرور باستخدام bcrypt
- ✅ المصادقة عبر OAuth (Manus)
- ✅ إدارة الجلسات الآمنة

## تشفير كلمات المرور

### استخدام bcrypt

يتم تشفير جميع كلمات المرور باستخدام **bcryptjs** قبل تخزينها في قاعدة البيانات.

**الخصائص:**
- **Salt Rounds**: 10 (توازن بين الأمان والأداء)
- **خوارزمية**: bcrypt (معيار صناعي)
- **التحديث التلقائي**: يتم اكتشاف الهاشات القديمة تلقائياً

### مثال على التشفير

```typescript
import { hashPassword, verifyPassword } from './server/password-service';

// تشفير كلمة مرور
const hashedPassword = await hashPassword('user_password_123');
// النتيجة: $2a$10$... (hash آمن)

// التحقق من كلمة مرور
const isValid = await verifyPassword('user_password_123', hashedPassword);
// النتيجة: true
```

## API Endpoints

### POST /api/trpc/auth.register

تسجيل مستخدم جديد

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

**رموز الخطأ:**
- `User with this email already exists` - البريد الإلكتروني مسجل بالفعل
- `Failed to register user` - خطأ في التسجيل

### POST /api/trpc/auth.login

دخول المستخدم

**Request:**
```json
{
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

**رموز الخطأ:**
- `Invalid email or password` - بريد أو كلمة مرور غير صحيحة

### GET /api/trpc/auth.me

الحصول على بيانات المستخدم الحالي

**Response:**
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com",
  "role": "user"
}
```

### POST /api/trpc/auth.logout

تسجيل خروج المستخدم

**Response:**
```json
{
  "success": true
}
```

## معايير كلمات المرور

### المتطلبات الدنيا:
- ✅ طول أدنى: 6 أحرف
- ✅ يجب أن تكون صيغة بريد إلكتروني صحيحة

### التوصيات:
- ✅ استخدام مزيج من الأحرف الكبيرة والصغيرة
- ✅ إضافة أرقام ورموز خاصة
- ✅ تجنب كلمات المرور الشائعة
- ✅ طول موصى به: 12+ حرف

## الأمان

### أفضل الممارسات المطبقة:

1. **تشفير bcrypt**
   - Salt rounds: 10
   - معيار صناعي موثوق
   - مقاومة للهجمات

2. **عدم الكشف عن المعلومات**
   - رسائل خطأ عامة ("Invalid email or password")
   - عدم الكشف عما إذا كان البريد موجود

3. **معالجة الأخطاء**
   - معالجة آمنة للاستثناءات
   - عدم تسرب معلومات حساسة

4. **الجلسات**
   - ملفات تعريف الارتباط الآمنة
   - حماية CSRF
   - انتهاء الصلاحية التلقائي

## الخطوات المستقبلية

### المرحلة التالية:

1. **التحقق من البريد الإلكتروني**
   ```typescript
   - إرسال رابط تحقق عند التسجيل
   - تأكيد البريد الإلكتروني قبل تفعيل الحساب
   ```

2. **نسيان كلمة المرور**
   ```typescript
   - إرسال رابط إعادة تعيين
   - انتهاء صلاحية الرابط بعد 24 ساعة
   - تحديث كلمة المرور بأمان
   ```

3. **المصادقة الثنائية (2FA)**
   ```typescript
   - رموز OTP عبر البريد الإلكتروني
   - تطبيقات المصادقة
   - مفاتيح الأمان
   ```

4. **تسجيل الدخول الاجتماعي**
   ```typescript
   - Google OAuth
   - Facebook Login
   - Apple Sign In
   ```

## اختبار المصادقة

### مثال على الاختبار:

```typescript
import { appRouter } from '../server/routers';

// إنشاء caller
const caller = appRouter.createCaller(ctx);

// اختبار التسجيل
const registerResult = await caller.auth.register({
  name: 'Test User',
  email: 'test@example.com',
  password: 'TestPassword123',
});

// اختبار الدخول
const loginResult = await caller.auth.login({
  email: 'test@example.com',
  password: 'TestPassword123',
});

// اختبار الحصول على بيانات المستخدم
const meResult = await caller.auth.me();
```

## الملفات ذات الصلة

- `server/password-service.ts` - خدمة تشفير كلمات المرور
- `server/routers.ts` - API endpoints
- `server/db.ts` - عمليات قاعدة البيانات
- `drizzle/schema.ts` - مخطط قاعدة البيانات
- `tests/auth.logout.test.ts` - اختبارات المصادقة

## المراجع

- [bcryptjs Documentation](https://github.com/dcodeIO/bcrypt.js)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
