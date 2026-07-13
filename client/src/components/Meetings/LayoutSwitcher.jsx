import { Menu } from '@headlessui/react';
import { Squares2X2Icon, ViewColumnsIcon, UserIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline';

const layouts = [
  { name: 'Gallery', icon: Squares2X2Icon },
  { name: 'Speaker', icon: ViewColumnsIcon },
  { name: 'Spotlight', icon: UserIcon, hostOnly: true },
];

export default function LayoutSwitcher({ currentLayout, onLayoutChange, isHost }) {
  return (
    <Menu as="div" className="relative inline-block">
      <Menu.Button className="bg-gray-700 text-white p-2 rounded-full hover:bg-gray-600">
        <Squares2X2Icon className="h-5 w-5" />
      </Menu.Button>
      <Menu.Items className="absolute bottom-12 right-0 bg-white rounded-lg shadow-xl py-2 w-40 z-50">
        {layouts.map(layout => {
          if (layout.hostOnly && !isHost) return null;
          return (
            <Menu.Item key={layout.name}>
              {({ active }) => (
                <button
                  onClick={() => onLayoutChange(layout.name)}
                  className={`flex items-center w-full px-4 py-2 text-sm ${active ? 'bg-gray-100' : ''} ${currentLayout === layout.name ? 'font-semibold text-blue-600' : 'text-gray-700'}`}
                >
                  <layout.icon className="h-4 w-4 mr-2" />
                  {layout.name}
                </button>
              )}
            </Menu.Item>
          );
        })}
      </Menu.Items>
    </Menu>
  );
}