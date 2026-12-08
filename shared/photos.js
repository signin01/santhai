// Every picture in the store is a real photograph from a free photo site:
//   Pexels   (https://www.pexels.com)  the first four departments
//   Unsplash (https://unsplash.com)    the newer departments, and the backup photos
// The image script downloads each one, tidies the background and saves it into public/photos.
//
//   id       the photo's number on its site (also used for the file names: <id>-640.jpg, <id>-1200.jpg)
//   by       photographer, shown on the Credits page
//   mode     "cutout" (product on a plain white background) or "scene" (photo with its own background,
//            shown as it is). Every photo says which one it is, so the script and the pages agree.
//   big      also save a tightly cropped version (<id>-hero.jpg) for the big full-width scenes
//   site     "pexels" (the default) or "unsplash"
//   cdn      Unsplash only: the picture's address on images.unsplash.com. An Unsplash photo number does
//            not spell out that address, so it is kept here. If it ever stops working, the image script
//            looks the photo up on its Unsplash page instead.
//   backups  Unsplash photo numbers that are used only when this photo cannot be downloaded. The first
//            one that works is saved under this photo's id, so the site never has to know. They are
//            looked up on their Unsplash page, and a paid "Unsplash+" photo is always skipped. A photo
//            marked "cutout" only accepts a backup that is also on a plain light background.
//
// Product names in server/data/catalog.js come from each photo's own title or description.
// Where the title names a brand and model the product uses it. Where it does not, the product gets a
// plain description such as "Black Backpack" and the brand "Generic".
//
// Licences: Pexels and Unsplash photos are free to use, attribution is not required (we credit anyway),
// and neither site allows selling unaltered copies or implying that the photographer endorses the store.
// Unsplash+ photos are paid and are never used here.

export const PHOTOS = [
  // Mobiles and tablets
  { id: '30930310', by: 'Jakub Zerdzicki', mode: 'cutout', backups: ['JZLxlsw2aYI'] },
  { id: '19060954', by: 'Ana Quirosa', mode: 'scene', backups: ['kB9PNZKqETA'] },
  { id: '18525574', by: 'Zana Latif', mode: 'scene', backups: ['fYBXeJUEGZM'] },
  { id: '16004744', by: 'Avinash Kumar', mode: 'scene', backups: ['PAUpwa_llTE'] },
  { id: '30466731', by: 'Imad Clicks', mode: 'scene', backups: ['mzNVfDZMUPA'] },
  { id: '13780425', by: 'DEBRAJ ROY', mode: 'scene', backups: ['V-iFRXuuBeQ'] },
  { id: '16150335', by: 'Rubaitul Azad', mode: 'scene', backups: ['15LQr2QttqU'] },
  { id: '8533349', by: 'Hanna Pad', mode: 'scene', backups: ['0cG_yQAdYIM'] },
  { id: '8137314', by: 'Lensmagicians', mode: 'scene', backups: ['7JbgHNq4h4k', 'XvSiM0xsFuE'] },

  // Electronics
  { id: '33481395', by: 'Kristian Krumov', mode: 'cutout', backups: ['lUMj2Zv5HUE', 'P7KF3cTRKcE'] },
  { id: '7333176', by: 'Gabs Gonzalez', mode: 'scene', backups: ['Zam8TvEgN5o', 'QdG-XZZF3rY'] },
  { id: '17664053', by: 'rhk.photo', mode: 'scene', backups: ['y8v7HIDvaWs', 'A6hzRnwR3vM'] },
  { id: '30428608', by: 'Vladislav Anchuk', mode: 'cutout', big: true, backups: ['GI6L2pkiZgQ', 'L0NApha-j0w'] },
  { id: '12266868', by: 'Paul Seling', mode: 'cutout', big: true, backups: ['rlJngr1ReOw', 'pHqt1DsHCx0'] },
  { id: '16149965', by: 'Rubaitul Azad', mode: 'scene', backups: ['AgLMrojqjAM', 'Mc5EwlPC3zA'] },
  { id: '13034999', by: 'Valerie Polishchuk', mode: 'scene', backups: ['mru38VH7tII', 'rN1hLIGV4gE'] },
  { id: '27129211', by: 'Şahin Doğdu', mode: 'scene', backups: ['g5Y5kjOwGwQ', 'S0B-pmGjdVA'] },
  { id: '4917455', by: 'jovan curayag', mode: 'scene', backups: ['mS95of4-oV0', 'eMw1fBx4_Wk'] },
  { id: '11031429', by: 'MOISES RIBEIRO', mode: 'scene', backups: ['AKrZkFJ5HOM', '6HDoRL0Y_-w'] },
  { id: '7772558', by: 'Caleb Oquendo', mode: 'cutout', backups: ['gbG65gRAGx4', 'gCoKHeHj-AU'] },
  { id: '5081420', by: 'cottonbro studio', mode: 'scene', backups: ['FF8Kqb86V38', 'hbTKIbuMmBI'] },
  { id: '3646165', by: 'Olena Bohovyk', mode: 'scene', backups: ['298rbw2yi2Q', 'q8Emkm9ooig'] },
  { id: '6837904', by: 'Alex Quezada', mode: 'scene', backups: ['W2Dta_Yiwfw', '_T4w3JDm6ug'] },
  { id: '37668073', by: 'Parth Patel', mode: 'scene', backups: ['IGUj70mKSyA', 'pf9ECW8hZKg'] },
  { id: '92723', by: 'Tranmautritam', mode: 'cutout', backups: ['0lZeJ4jl2sI'] },
  { id: '6891485', by: 'Crisher P.H', mode: 'cutout', backups: ['6qesnUQceJA', 'gGgoDJRD2WM'] },
  { id: '812264', by: 'Tuur Tisseghem', mode: 'cutout', backups: ['Hin-rzhOdWs', 'RSCirJ70NDM'] },
  { id: '10655906', by: 'Adrian Regeci', mode: 'cutout', backups: ['KfEAduS-4XQ', '0FdUU3zlVlI'] },
  { id: '7151694', by: 'Helena Lopes', mode: 'scene', backups: ['k2RRbTIxAt8', 'TAsJIiyS_nM'] },
  { id: '9097374', by: 'thiago japyassu', mode: 'scene', backups: ['FNhyekndnSM', 'xb0lxn8hEEE'] },
  { id: '18114576', by: 'Christian Zimmermann', mode: 'cutout', backups: ['tROXvYvFtB4', 'cHlK4sZXOQo'] },
  { id: '13094372', by: 'Kamil Zubrzycki', mode: 'scene', backups: ['p5rgceFiOH0', 'sfKigQv7viY'] },
  { id: '7987849', by: 'Mikhail Nilov', mode: 'cutout', backups: ['1BWgIS_-05E', 'C8fNek50OhU'] },
  { id: '9182739', by: 'Erik Mclean', mode: 'scene', backups: ['0VfnZbQd98c', 'H5IXIH254AU'] },
  { id: '13456575', by: 'WASSIM AHMED', mode: 'scene', backups: ['PqqkWmCKobE', 'Dw4CrTVc6ic'] },
  { id: '3945684', by: 'cottonbro studio', mode: 'cutout', backups: ['I9TaTsU_VnE', 'mVI7sD0nTlA'] },
  { id: '24347621', by: 'Jakub Zerdzicki', mode: 'cutout', backups: ['AUefYR7RrWc', 'RWo6JqzzhDU'] },

  // Fashion
  { id: '9853355', by: 'Gustavo Gimenez', mode: 'scene', backups: ['YJUsc9aZg9s', '7fEgCk-1Hkw'] },
  { id: '18368102', by: 'Wolrider YURTSEVEN', mode: 'scene', backups: ['JM-qKEd1GMI', 'XwWGyrVidZE'] },
  { id: '27971672', by: 'Ana Vieira', mode: 'scene', backups: ['Ueu_6ZrVb80', 'AZTpFmYBzzs'] },
  { id: '18188521', by: 'Wolrider YURTSEVEN', mode: 'scene', backups: ['gFrvwodhSco', '1Leao7o91rk'] },
  { id: '2057318', by: 'Prime Cinematics', mode: 'scene', backups: ['BVMIhGpL_Qo', 'i8OruGmFXtw'] },
  { id: '5526492', by: 'Akanksha Jain', mode: 'cutout', big: true, backups: ['8fwHUu_QaKs', '8J0zA88go3o'] },
  { id: '33378887', by: 'Jonathan Pagaoa', mode: 'scene', backups: ['1IRnESiBIU4', 'kpnkWLoM3cE'] },
  { id: '15557047', by: 'Ali Pli', mode: 'cutout', backups: ['RnPqv7KkKBU', '2nST4hbvTkc'] },
  { id: '15059774', by: 'Collab Media', mode: 'cutout', backups: ['99NxpMVxWDA', 'Y8_JIgWPxDg'] },
  { id: '39102103', by: 'Vineeth Unni', mode: 'scene', backups: ['kdCAFbPVbCs', '6hLsTO0c440'] },
  { id: '9413426', by: 'Way Studios', mode: 'scene', backups: ['Ae3OHpJfngc', '9D0Tzqq7J2k'] },
  { id: '3419331', by: 'Sairam Rasa', mode: 'scene', backups: ['bBTWoeep1vw', 'nKAJyiYfXuM'] },
  { id: '4801853', by: 'jerin mathew', mode: 'scene', backups: ['lz6z9GZu8hk', '4R_WEmhx8og'] },
  { id: '20197656', by: 'Wallace Chuck', mode: 'cutout', big: true, backups: ['E7aYDcaT19I', 'WwJhYcX-pFI'] },
  { id: '16739804', by: 'Oktay Köseoğlu', mode: 'scene', backups: ['B6z8FAfi7zY', 'IDxycfsJrJI'] },
  { id: '7858515', by: 'Emre Vonal', mode: 'cutout', backups: ['D3n859qG03U', 'K62u25Jk6vo'] },
  { id: '8360292', by: 'Viany J. Jimenez', mode: 'cutout', backups: ['JkZWswSre3g', 'qKGn3R2Xoig'] },
  { id: '36367488', by: 'Valentin Ivantsov', mode: 'cutout', backups: ['1Pgq9ZpIatI', 'TK-rrTgYqzo'] },
  { id: '22434759', by: 'Muneeb Malhotra', mode: 'cutout', backups: ['BXWGZgFhBuU', 'J4DnKxz_3sA'] },
  { id: '27046143', by: 'José Martin Segura Benites', mode: 'cutout', backups: ['pFLNV4gkXsc', 'lnbuoKz2GlM'] },
  { id: '27467367', by: 'Gül Işık', mode: 'scene', backups: ['n9UT2Knvu8g', '8WO2s6Yr0Ok'] },
  { id: '3731256', by: 'Luis Quintero', mode: 'scene', backups: ['S1mSsru32QM', 'iFelMiWMuO4'] },
  { id: '5729403', by: 'Garreth Brown', mode: 'scene', backups: ['4v1cMdT1480', 'pVUa7tSbXS4'] },
  { id: '13976002', by: 'Dragan Tomić', mode: 'scene', backups: ['LK5Ud5yRuz4', 'm1m2EZOZVwA'] },
  { id: '6786666', by: 'Artem Podrez', mode: 'scene', backups: ['SUA238ozrU4', 'h3qsf19IY9Y'] },
  { id: '26956136', by: 'Mohamed Abdelghaffar', mode: 'scene', backups: ['t8HiP3e5abg', '8XZBP38QJFM'] },
  { id: '31959216', by: 'Shivam Patil', mode: 'scene', backups: ['rH16wMV8ImM', 'KAx7H0jxo28'] },

  // Home and kitchen
  { id: '36983004', by: 'thiago japyassu', mode: 'scene', backups: ['y6CIWdafYPw', 'LuYx4mH9jOE'] },
  { id: '15631162', by: 'Nadin Sh', mode: 'scene' },
  { id: '38274449', by: 'Valentin Ivantsov', mode: 'scene', backups: ['wiOEVPVRfW4', 'dvuHNTJxIsg'] },
  { id: '6032792', by: 'Kaboompics', mode: 'scene', backups: ['ftA71vetxuo', 'xPSBoaJNs2g'] },
  { id: '10965749', by: 'Engin Akyurt', mode: 'scene', backups: ['WQSxikYowY0', 'pVD5AIpHNhU'] },
  { id: '1450907', by: 'david yohanes', mode: 'scene', backups: ['gLQD-xUeYKA', 'pL-pk8d558Y'] },
  { id: '1450903', by: 'david yohanes', mode: 'scene', backups: ['IBsRf_p0tHI', 'koXgntCxxnY'] },
  { id: '35041643', by: 'Milton Das', mode: 'scene', backups: ['QAKXeDt7E-U', 'KwU5Cl0LSXs'] },
  { id: '31516324', by: 'Em Everyday Living', mode: 'scene', backups: ['OPBEo6Nq3RM'] },
  { id: '8330506', by: 'Taha Samet Arslan', mode: 'scene' },
  { id: '6312177', by: 'Katrin Bolovtsova', mode: 'cutout', backups: ['he_xuL-CyyI', 'nDd3dIkkOLo'] },
  { id: '8263851', by: 'Prem Singh Tanwar', mode: 'cutout', backups: ['f6qikSrOf9s', 'ell6njUAjOM'] },
  { id: '8534172', by: 'Hanna Pad', mode: 'cutout' },
  { id: '7439756', by: 'cottonbro studio', mode: 'cutout', big: true, backups: ['eaPY9WRdLmA', 'w9JhnvNyNog'] },

  // Grocery
  { id: 'g1vbQXOy0cI', by: 'Jonny Caspari', mode: 'scene', site: 'unsplash', cdn: 'photo-1527960392543-80cd0fa46382', backups: ['z8PEoNIlGlg', 'cVOyHIkaVoY'] },
  { id: '8-AJzZqlnXQ', by: 'Elvira Gimenez', mode: 'scene', site: 'unsplash', cdn: 'photo-1770837776918-6f60f5fe4b35', backups: ['wQFmDhrvVSs'] },
  { id: 'xdZASg5djeA', by: 'Kotagauni Srinivas', mode: 'scene', site: 'unsplash', cdn: 'photo-1760625142154-0d899eacedb7' },
  { id: 'OlkVCHbPDao', by: 'Surja Sen Das Raj', mode: 'scene', site: 'unsplash', cdn: 'photo-1702097034630-88a759b9923f', backups: ['BjHkgucOJso'] },
  { id: 'zJ7il5zfAdQ', by: 'Victor Serban', mode: 'scene', site: 'unsplash', cdn: 'photo-1584053386451-f078fff801ae' },
  { id: 'Zo-ngH5XqhY', by: 'Zoshua Colah', mode: 'scene', site: 'unsplash', cdn: 'photo-1789989472877-0957bb0f804a' },
  { id: 'W1OjZrc7XAo', by: 'Zoshua Colah', mode: 'scene', site: 'unsplash', cdn: 'photo-1757801333112-7b89af15c7fe', backups: ['iCgfwfqgdzo'] },
  { id: 'aV7yo29mC5s', by: 'R. G', mode: 'scene', site: 'unsplash', cdn: 'photo-1790159229435-c4afa22ebbb4', backups: ['UkZTrsmjHII'] },
  { id: 'toNsBIX1B-4', by: 'Andrew M', mode: 'scene', site: 'unsplash', cdn: 'photo-1571126915601-586d90270e3f', backups: ['-irNbHWY-Zw'] },
  { id: 'NPrWYa69Mz0', by: 'Ratul Ghosh', mode: 'scene', site: 'unsplash', cdn: 'photo-1596040033229-a9821ebd058d', backups: ['JXUkZmmGxHg'] },
  { id: 'LkL_SShz8as', by: 'Tamanna Rumee', mode: 'scene', site: 'unsplash', cdn: 'photo-1772985427174-e140b55944a5', backups: ['TzN2odwnesg'] },

  // Beauty
  { id: '5EIC9E9Strw', by: 'NIKHIL', mode: 'scene', site: 'unsplash', cdn: 'photo-1632221522866-bf40bad1db53', backups: ['no1Zh1HbMek'] },
  { id: 'EbEMX_BIkaA', by: 'Ahmadreza Rezaie', mode: 'scene', site: 'unsplash', cdn: 'photo-1771764704818-863592175d07' },
  { id: 'Yh9FrbN5Bts', by: 'Qasim Malick', mode: 'scene', site: 'unsplash', cdn: 'photo-1626895872564-b691b6877b83', backups: ['n57LqBlWZxo', '-NLfVaPLwmQ'] },
  { id: 'xwM61TPMlYk', by: 'Shamblen Studios', mode: 'scene', site: 'unsplash', cdn: 'photo-1596462502278-27bfdc403348' },
  { id: '2b0JeJTEclQ', by: 'Jeroen den Otter', mode: 'scene', site: 'unsplash', cdn: 'photo-1523293182086-7651a899d37f' },
  { id: 'potCPE_Cw8A', by: 'Fernando Andrade', mode: 'scene', site: 'unsplash', cdn: 'photo-1541643600914-78b084683601' },
  { id: '4sKdeIMiFEI', by: 'Laura Chouette', mode: 'scene', site: 'unsplash', cdn: 'photo-1594035910387-fea47794261f' },
  { id: 'GjJZ5HBl2qQ', by: 'Point Normal', mode: 'scene', site: 'unsplash', cdn: 'photo-1713768704571-6aeb0d0e5105' },
  { id: 'K1k8M_bb2bM', by: 'Ela De Pure', mode: 'scene', site: 'unsplash', cdn: 'photo-1747858989102-cca0f4dc4a11', backups: ['gr6Rp3Rjfw8'] },
  { id: 'GPsT7qrkHjw', by: 'Juan Domenech', mode: 'scene', site: 'unsplash', cdn: 'photo-1647900893846-e6ab4048e824' },

  // Books and stationery
  { id: 'RCQ3OFg1hQA', by: 'emma soupart', mode: 'scene', site: 'unsplash', cdn: 'photo-1781629784120-3c0cc98b233f' },
  { id: 'LUGuCtvlk1Q', by: 'Gülfer ERGİN', mode: 'scene', site: 'unsplash', cdn: 'photo-1610116306796-6fea9f4fae38', backups: ['Ft_Wn-K5YH8'] },
  { id: '2q_frVRXWfQ', by: 'Kelly Sikkema', mode: 'scene', site: 'unsplash', cdn: 'photo-1612367980327-7454a7276aa7', backups: ['dgVSuJu58C0'] },
  { id: 'rtuIemEGvRU', by: 'James Thompson', mode: 'scene', site: 'unsplash', cdn: 'photo-1772408195534-8a080196dd51', backups: ['Hx-4TbpsoIw'] },
  { id: 'mexeVPlTB6k', by: 'Jess Bailey', mode: 'scene', site: 'unsplash', cdn: 'photo-1541140911322-98afe66ea6da', backups: ['FoKO4DpXamQ'] },
  { id: '8XddFc6NkBY', by: 'Art Lasovsky', mode: 'scene', site: 'unsplash', cdn: 'photo-1518674660708-0e2c0473e68e', backups: ['LxphooAHzvc'] },
  { id: 'fW3GPYI4q4s', by: 'jason hu', mode: 'scene', site: 'unsplash', cdn: 'photo-1782829522362-1375968d0e6a', backups: ['TpgyHmt1M-Y'] },
  { id: 'Fe3xy9C9wow', by: 'Mahbod Akhzami', mode: 'scene', site: 'unsplash', cdn: 'photo-1609881532802-493ca789f868', backups: ['l3N9Q27zULw', 'XFNRyAje06Y'] },

  // Toys
  { id: 'kn-UmDZQDjM', by: 'Xavi Cabrera', mode: 'scene', site: 'unsplash', cdn: 'photo-1587654780291-39c9404d746b', backups: ['rgP93cPsVEc', 'gLosTt_i3E0'] },
  { id: 'DJSJVSTOHp0', by: 'Jason Leung', mode: 'scene', site: 'unsplash', cdn: 'photo-1777351396220-9a3801de44df' },
  { id: 'ijSX7T_JDwQ', by: 'Geoffrey Moffett', mode: 'scene', site: 'unsplash', cdn: 'photo-1769072385024-c962e061c523' },
  { id: 'bDlIr4OCqS0', by: 'Chloe', mode: 'scene', site: 'unsplash', cdn: 'photo-1766465182486-1d558f382494' },
  { id: '75IgLbgqRls', by: 'Carter Baran', mode: 'scene', site: 'unsplash', cdn: 'photo-1602734846297-9299fc2d4703', backups: ['WAVA6ZbothA'] },
  { id: 'Lvy_S3ELzIs', by: 'Donald Tran', mode: 'scene', site: 'unsplash', cdn: 'photo-1567646303972-f7de3a9c0a05', backups: ['inI8GnmS190'] },
  { id: '3WceTBlUoMs', by: 'Nik Korba', mode: 'scene', site: 'unsplash', cdn: 'photo-1629760946220-5693ee4c46ac', backups: ['3M7d8eJFkgM'] },
  { id: 'C09NUA6aM2o', by: 'Isaac Martin', mode: 'scene', site: 'unsplash', cdn: 'photo-1609708536965-6e5b915b195b', backups: ['Riz1qAplMQk'] },
  { id: '2G9inL8M1VE', by: 'Héctor J. Rivas', mode: 'scene', site: 'unsplash', cdn: 'photo-1758964087156-0eac97044f84', backups: ['IFiT3qR_t-s'] },
  { id: 'p0OlRAAYXLY', by: 'Giorgio Trovato', mode: 'scene', site: 'unsplash', cdn: 'photo-1581235720704-06d3acfcb36f' },

  // Sports
  { id: 'qWs_Wa1JrKM', by: 'Peter Glaser', mode: 'scene', site: 'unsplash', cdn: 'photo-1486286701208-1d58e9338013', backups: ['OgqWLzWRSaI'] },
  { id: 'dKCKiC0BQtU', by: 'Wesley Tingey', mode: 'scene', site: 'unsplash', cdn: 'photo-1575361204480-aadea25e6e68', backups: ['KWQ2kQtxiKE'] },
  { id: 'KGrQ_DNABik', by: 'Village Cricket Co', mode: 'scene', site: 'unsplash', cdn: 'photo-1758791184255-411236a49346' },
  { id: 'oDs_AxeR5g4', by: 'Alessandro Bogliari', mode: 'scene', site: 'unsplash', cdn: 'photo-1531415074968-036ba1b575da' },
  { id: 'BfaBLVCBTI8', by: 'Kylie Osullivan', mode: 'scene', site: 'unsplash', cdn: 'photo-1627627256672-027a4613d028', backups: ['FtwyEsB0u1o', 'eK-VtYIZHNw'] },
  { id: 'eLZwsPO8cCQ', by: 'Hoi Pham', mode: 'scene', site: 'unsplash', cdn: 'photo-1622163642998-1ea32b0bbc67' },
  { id: 'VRqmHMYMq1c', by: 'Allison Saeng', mode: 'scene', site: 'unsplash', cdn: 'photo-1708312604109-16c0be9326cd', backups: ['aFZ1F3y-ZtU'] },
  { id: 'vDkKAbY__v4', by: 'Blend Archive', mode: 'scene', site: 'unsplash', cdn: 'photo-1703668984128-b506579acdd2', backups: ['H-qxKCedhcc'] },
  { id: 'YmaOkRjoBVc', by: 'Tuaans', mode: 'scene', site: 'unsplash', cdn: 'photo-1763004871583-4183d64096b1' },
  { id: 'XmvuWRDimrg', by: 'Bogdan Yukhymchuk', mode: 'scene', site: 'unsplash', cdn: 'photo-1549719386-74dfcbf7dbed', backups: ['XuKvMDhRx68'] },

  // Furniture and decor
  { id: 'JSUUbTs_UZ0', by: 'syahmi syahir', mode: 'scene', site: 'unsplash', cdn: 'photo-1774294067819-91abcd349372', backups: ['RCWIK0fsETc'] },
  { id: '144LTaRYmo8', by: 'Jesse Kojo Kuntoh', mode: 'scene', site: 'unsplash', cdn: 'photo-1776548759455-310ef8cd49ec' },
  { id: 'lmpwNdCEIVI', by: 'Brooke Balentine', mode: 'scene', site: 'unsplash', cdn: 'photo-1758491037354-26d601d3cadd', backups: ['kvmdsTrGOBM'] },
  { id: 'fZuleEfeA1Q', by: 'Phillip Goldsberry', mode: 'scene', site: 'unsplash', cdn: 'photo-1555041469-a586c61ea9bc', backups: ['pYqXT6hoRbQ'] },
  { id: '4Co4l84sJWg', by: 'personalgraphic.com', mode: 'scene', site: 'unsplash', cdn: 'photo-1691480152351-4b3f2c89ccff', backups: ['KEGGJPKxcSc'] },
  { id: 'BEEyeib-am8', by: 'Trnava University', mode: 'scene', site: 'unsplash', cdn: 'photo-1588580000645-4562a6d2c839' },
  { id: 'h_BP6DlGOvo', by: 'Costa Live', mode: 'scene', site: 'unsplash', cdn: 'photo-1758977404039-6e834be8eca8', backups: ['08LvhOkBHQA', 'NFbwes_e-jI'] },
  { id: 'L0xOtAnv94Y', by: 'Ocean Ng', mode: 'scene', site: 'unsplash', cdn: 'photo-1563861826100-9cb868fdbe1c', backups: ['1RGvrDGu9kA'] },
  { id: 'R0qthXq3jec', by: 'Chloe Bolton', mode: 'scene', site: 'unsplash', cdn: 'photo-1597696929736-6d13bed8e6a8', backups: ['zeGT9j4ltRA', 'WUrXahlyjBo'] },
  { id: 'TSKYvXf1d4M', by: 'Febri Adiawarja', mode: 'scene', site: 'unsplash', cdn: 'photo-1762755647813-017e128a4ba0', backups: ['Mq9imlu_c9I', 'PhDeqpcemjQ'] },

];

export const photoById = Object.fromEntries(PHOTOS.map((p) => [p.id, p]));

export const siteOf = (photo) => photo.site ?? 'pexels';
export const siteName = (photo) => (siteOf(photo) === 'unsplash' ? 'Unsplash' : 'Pexels');

// Where each photo lives (for downloads and for the credit links).
export const pexelsFile = (id, width = 1600) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
export const pexelsPage = (id) => `https://www.pexels.com/photo/${id}/`;

// Unsplash serves resized copies from images.unsplash.com. "fm=jpg" makes sure the copy is a JPEG.
export const unsplashFile = (cdn, width = 1600) => `https://images.unsplash.com/${cdn}?fm=jpg&q=80&fit=max&w=${width}`;
export const unsplashPage = (id) => `https://unsplash.com/photos/${id}`;

export const photoPage = (photo) => (siteOf(photo) === 'unsplash' ? unsplashPage(photo.id) : pexelsPage(photo.id));
