import { Form, Head } from '@inertiajs/react';
import { BookOpen, GraduationCap, ShieldCheck } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Register" />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6 border-t-2 border-[#ffad00] bg-[#0d1625] p-5 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-7 [&_label]:text-[10px] [&_label]:font-semibold [&_label]:tracking-wide [&_label]:uppercase [&_input]:border-[#26344a] [&_input]:bg-[#08101c] [&_input]:text-white [&_input]:placeholder:text-slate-500"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="flex items-center justify-between gap-3 border border-[#26344a] bg-[#08101c] p-4 text-white">
                            <span className="flex items-center gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ffad00] text-[#101827]">
                                    <BookOpen className="size-5" />
                                </span>
                                <span>
                                    <p className="text-sm font-semibold">New patron enrollment</p>
                                    <p className="mt-0.5 text-xs text-slate-400">Create your Alexandria library card</p>
                                </span>
                            </span>
                            <span className="hidden rounded-full border border-[#6c4b18] px-2 py-1 text-[9px] font-bold text-[#ffba22] uppercase sm:inline">Step 1 of 2</span>
                        </div>

                        <div className="grid gap-4">
                            <div className="flex items-center gap-2 border-b border-[#26344a] pb-2 text-[10px] font-bold tracking-wide text-[#ffba22] uppercase">
                                <GraduationCap className="size-4 text-[#ffad00]" />
                                Identity and enrollment
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="student_id">Student ID</Label>
                                <Input
                                    id="student_id"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    name="student_id"
                                    placeholder="Student ID"
                                />
                                <InputError message={errors.student_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="name">Full Name</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    tabIndex={2}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Full name"
                                />
                                <InputError
                                    message={errors.name}
                                    className="mt-2"
                                />
                            </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={3}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="email@example.com"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="contact_number">Contact Number</Label>
                                <Input
                                    id="contact_number"
                                    type="tel"
                                    required
                                    tabIndex={4}
                                    autoComplete="tel"
                                    name="contact_number"
                                    placeholder="Contact number"
                                />
                                <InputError message={errors.contact_number} />
                            </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="course_program">Course/Program</Label>
                                <select
                                    id="course_program"
                                    className="w-full rounded-md border border-[#26344a] bg-[#08101c] px-3 py-2.5 text-xs text-white outline-none focus:border-[#ffad00]"
                                    required
                                    tabIndex={5}
                                    name="course_program"
                                    defaultValue=""
                                >
                                    <option value="" disabled>Select your college course</option>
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
                                <InputError message={errors.course_program} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="year_level">Year Level</Label>
                                <select
                                    id="year_level"
                                    className="w-full rounded-md border border-[#26344a] bg-[#08101c] px-3 py-2.5 text-xs text-white outline-none focus:border-[#ffad00]"
                                    required
                                    tabIndex={6}
                                    name="year_level"
                                    defaultValue=""
                                >
                                    <option value="" disabled>Select your year level</option>
                                    <option value="1st Year">1st Year</option>
                                    <option value="2nd Year">2nd Year</option>
                                    <option value="3rd Year">3rd Year</option>
                                    <option value="4th Year">4th Year</option>
                                    <option value="Graduate">Graduate</option>
                                </select>
                                <InputError message={errors.year_level} />
                            </div>
                            </div>

                            <div className="mt-2 flex items-center gap-2 border-b border-[#26344a] pb-2 text-[10px] font-bold tracking-wide text-[#ffba22] uppercase">
                                <ShieldCheck className="size-4 text-[#ffad00]" />
                                Secure access credentials
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="password">Password</Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={7}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder="Password"
                                    passwordrules={passwordRules}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    Confirm password
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={8}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder="Confirm password"
                                    passwordrules={passwordRules}
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 w-full bg-gradient-to-r from-[#ffad00] to-[#ed8500] font-bold text-[#111827] hover:brightness-110"
                                tabIndex={9}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}
                                Issue library card
                            </Button>
                        </div>

                        <div className="text-center text-sm text-slate-400">
                            Already have an account?{' '}
                            <TextLink href={login()} className="text-[#ffba22]" tabIndex={10}>
                                Log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
