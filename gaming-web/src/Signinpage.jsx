import React from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Signinpage() {
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const username = e.target.username.value;
        const email = e.target.email.value;
        const password = e.target.password.value;
        const profilePictureUrl = e.target.profilePictureUrl.value;
        const usertype = 'user'; // Set the usertype to 'user' for all signups
        const newUser = { username, email, password, profilePictureUrl, usertype };
        try {
                const response = await axios.post('http://localhost:3000/signup', newUser);
                const data = response.data;
                console.log('User signed up successfully:', data);
                navigate('/profile', { state: { username: data.username, email: data.email, profilePictureUrl: data.profilePictureUrl, usertype: data.usertype } });
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
    }

  return (
    <div className='siginpage w-full h-[83vh] flex flex-row justify-start items-start align-top'>
      <div className='flex-col items-center justify-center bg-black/30 p-8 shadow-md w-1/3 h-full'>
        <h2 className='text-2xl font-bold mb-4'>Sign In</h2>
        <form onSubmit={handleSubmit}>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='username'>
                Username
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='username'
                name='username'
                type='text'
                placeholder='Username'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='email'>
                Email
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='email'
                name='email'
                type='email'
                placeholder='Email'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='password'>
                Password
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='password'
                name='password'
                type='password'
                placeholder='Password'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='profile-picture-url'>
                Profile Picture URL
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='profile-picture-url'
                name='profilePictureUrl'
                type='text'
                placeholder='Profile Picture URL'
            />
            </div>
            <button
            className='bg-blue-500 hover:bg-blue-700 text-black font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline'
            type='submit'
            >
            Sign In
            </button>
        </form>
      </div>
    </div>
  )
}

export default Signinpage
