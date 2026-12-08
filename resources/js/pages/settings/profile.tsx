import { Form, Head, router, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera } from 'lucide-react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;
    const isStudent = auth.user.role === 'user';
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState(auth.user.avatar ?? '');
    const avatarInput = useRef<HTMLInputElement>(null);

    const sendConcern = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSending(true);
        router.post('/notifications/concerns', { subject, message }, {
            preserveScroll: true,
            onSuccess: () => { setSubject(''); setMessage(''); },
            onFinish: () => setSending(false),
        });
    };

    const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (file) {
            setAvatarPreview(URL.createObjectURL(file));
        }
    };

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                {/* Profile Information Overview Card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0d162b] to-[#1a2b54] p-5 text-white shadow-sm dark:border-slate-800">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            <Avatar className="size-16 border-2 border-[#ffab00] shadow-md">
                                <AvatarImage src={avatarPreview || auth.user.avatar} alt={auth.user.name} />
                                <AvatarFallback className="bg-[#ffab00] text-xl font-bold text-[#10182d]">
                                    {auth.user.name.slice(0, 1).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-bold text-white">{auth.user.name}</h2>
                                    <span className="rounded-md bg-[#ffab00] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#10182d]">
                                        {auth.user.role === 'super_admin' ? 'Super Administrator' : auth.user.role === 'admin' ? 'Administrator' : auth.user.role === 'staff' ? 'Staff' : 'Student'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-300">{auth.user.email}</p>
                                {isStudent && auth.user.student_id && (
                                    <p className="mt-0.5 text-[11px] text-amber-300">
                                        Student ID: <span className="font-mono font-bold">{auth.user.student_id}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                <span className="block text-[10px] text-slate-400">Account Status</span>
                                <span className="font-semibold text-emerald-400">Active</span>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                <span className="block text-[10px] text-slate-400">Member Since</span>
                                <span className="font-semibold text-white">
                                    {auth.user.created_at
                                        ? new Date(auth.user.created_at).toLocaleDateString(undefined, {
                                              year: 'numeric',
                                              month: 'short',
                                          })
                                        : 'Active'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <Heading
                    variant="small"
                    title="Profile Details & Edit"
                    description={isStudent ? "View and update your personal info, contact number, and program" : "View and update your personal info and contact number"}
                />

                <Form
                    {...ProfileController.update.form()}
                    encType="multipart/form-data"
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                                <Avatar className="size-16">
                                    <AvatarImage src={avatarPreview} alt="Profile preview" />
                                    <AvatarFallback className="bg-[#ffab00] text-xl font-semibold text-[#10182d]">{auth.user.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="text-sm font-semibold">Profile picture</p>
                                    <p className="text-xs text-slate-500">JPG, PNG, or WebP up to 5 MB</p>
                                    <input ref={avatarInput} type="file" name="avatar" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} className="sr-only" />
                                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => avatarInput.current?.click()}><Camera className="mr-2 size-4" /> Change picture</Button>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>

                                <Input
                                    id="name"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    required
                                    autoComplete="name"
                                    placeholder="Full name"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    required
                                    autoComplete="username"
                                    placeholder="Email address"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.email}
                                />
                            </div>

                            {isStudent && (
                                <div className="grid gap-2">
                                    <Label htmlFor="student_id">Student ID</Label>

                                    <Input
                                        id="student_id"
                                        className="mt-1 block w-full bg-muted"
                                        value={auth.user.student_id ?? 'Not assigned'}
                                        readOnly
                                        disabled
                                    />

                                    <p className="text-muted-foreground text-sm">
                                        Student ID can only be changed by an administrator.
                                    </p>
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="contact_number">Contact number</Label>

                                <Input
                                    id="contact_number"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.contact_number ?? ''}
                                    name="contact_number"
                                    autoComplete="tel"
                                    placeholder="Contact number"
                                />

                                <InputError className="mt-2" message={errors.contact_number} />
                            </div>

                            {isStudent && (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="course_program">Course or program</Label>

                                        <select
                                            id="course_program"
                                            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 mt-1 block h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-[3px]"
                                            defaultValue={auth.user.course_program ?? ''}
                                            name="course_program"
                                        >
                                            <option value="" disabled>Select your course or program</option>
                                            <option value="Bachelor of Science in Information Technology">Bachelor of Science in Information Technology</option>
                                            <option value="Bachelor of Science in Computer Science">Bachelor of Science in Computer Science</option>
                                            <option value="Bachelor of Science in Business Administration">Bachelor of Science in Business Administration</option>
                                            <option value="Bachelor of Science in Accountancy">Bachelor of Science in Accountancy</option>
                                            <option value="Bachelor of Science in Nursing">Bachelor of Science in Nursing</option>
                                            <option value="Bachelor of Science in Psychology">Bachelor of Science in Psychology</option>
                                            <option value="Bachelor of Science in Criminology">Bachelor of Science in Criminology</option>
                                            <option value="Bachelor of Science in Hospitality Management">Bachelor of Science in Hospitality Management</option>
                                            <option value="Bachelor of Science in Civil Engineering">Bachelor of Science in Civil Engineering</option>
                                            <option value="Bachelor of Science in Mechanical Engineering">Bachelor of Science in Mechanical Engineering</option>
                                            <option value="Bachelor of Elementary Education">Bachelor of Elementary Education</option>
                                            <option value="Bachelor of Secondary Education">Bachelor of Secondary Education</option>
                                        </select>

                                        <InputError className="mt-2" message={errors.course_program} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="year_level">Year level</Label>

                                        <select
                                            id="year_level"
                                            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 mt-1 block h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-[3px]"
                                            defaultValue={auth.user.year_level ?? ''}
                                            name="year_level"
                                        >
                                            <option value="" disabled>Select your year level</option>
                                            <option value="1st Year">1st Year</option>
                                            <option value="2nd Year">2nd Year</option>
                                            <option value="3rd Year">3rd Year</option>
                                            <option value="4th Year">4th Year</option>
                                            <option value="Graduate">Graduate</option>
                                        </select>

                                        <InputError className="mt-2" message={errors.year_level} />
                                    </div>
                                </>
                            )}

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div>
                                        <p className="text-muted-foreground -mt-4 text-sm">
                                            Your email address is unverified.{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                            >
                                                Click here to re-send the
                                                verification email.
                                            </Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <div className="mt-2 text-sm font-medium text-green-600">
                                                A new verification link has been
                                                sent to your email address.
                                            </div>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >
                                    Save
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            {isStudent && (
                <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900/60">
                    <Heading
                        variant="small"
                        title="Report a concern"
                        description="Send a message to the library administrator"
                    />
                    <form onSubmit={sendConcern} className="mt-5 space-y-3">
                        <Input
                            required
                            value={subject}
                            onChange={(event) => setSubject(event.target.value)}
                            placeholder="Subject"
                            aria-label="Subject"
                        />
                        <textarea
                            required
                            value={message}
                            onChange={(event) => setMessage(event.target.value)}
                            placeholder="Tell the administrator what happened..."
                            rows={4}
                            aria-label="Concern message"
                            className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full resize-none rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
                        />
                        <Button type="submit" disabled={sending}>
                            {sending ? 'Sending...' : 'Send concern'}
                        </Button>
                    </form>
                </section>
            )}

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
